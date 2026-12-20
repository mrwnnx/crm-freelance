-- CRM Freelance — Connecteur Claude (serveur MCP), phase 2 : écritures limitées.
-- À exécuter une fois dans Supabase, APRÈS 0004_mcp.sql : SQL Editor → New query → coller → Run.
-- Sans effet pour l'app du CRM : tout ce qui suit ne vise que les jetons donnés à Claude.
--
-- Claude peut désormais :
--   • ajouter des contacts ;
--   • noter un échange (activité) sur un de tes contacts ;
--   • changer une opportunité d'étape et fixer sa prochaine relance.
-- Claude ne peut toujours PAS : supprimer quoi que ce soit, modifier un contact, créer une
-- opportunité, changer son titre ou son montant, ni toucher aux réglages, modèles ou étapes.
-- Ces règles sont dans la base : elles valent aussi si le jeton est utilisé hors du serveur MCP.

-- =========================================================
-- 1. Ouvrir uniquement ces trois écritures
-- =========================================================
drop policy "oauth: no insert" on public.contacts;
drop policy "oauth: no insert" on public.activities;
drop policy "oauth: no update" on public.opportunities;

-- =========================================================
-- 2. Compteur d'écritures par jour (300 au maximum par compte)
-- =========================================================
create table public.mcp_write_counts (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  writes int not null default 0,
  primary key (user_id, day)
);
alter table public.mcp_write_counts enable row level security;
-- Aucune politique : seule la fonction ci-dessous (security definer) y accède.

create or replace function public.mcp_daily_write_limit() returns int
language sql immutable set search_path = '' as $$ select 300 $$;

-- =========================================================
-- 3. Contrôle de chaque écriture faite par Claude
-- =========================================================
create or replace function public.mcp_guard_write() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_writes int;
begin
  if not public.is_oauth_client() then return new; end if;
  if v_user is null or not public.oauth_session_alive() then
    raise exception 'mcp_revoked' using errcode = '42501';
  end if;

  if tg_table_name = 'activities' then
    -- Le contact (et l'opportunité) doivent être à la personne, et aller ensemble.
    if not exists (select 1 from public.contacts c where c.id = new.contact_id and c.user_id = v_user) then
      raise exception 'mcp_contact_not_found' using errcode = '42501';
    end if;
    if new.opportunity_id is not null and not exists (
      select 1 from public.opportunities o
      where o.id = new.opportunity_id and o.user_id = v_user and o.contact_id = new.contact_id
    ) then
      raise exception 'mcp_opportunity_not_found' using errcode = '42501';
    end if;
  elsif tg_table_name = 'opportunities' then
    -- Seuls l'étape et la prochaine relance peuvent changer.
    if new.user_id is distinct from old.user_id
       or new.contact_id is distinct from old.contact_id
       or new.title is distinct from old.title
       or new.amount_minor is distinct from old.amount_minor
       or new.currency is distinct from old.currency
       or new.expected_close_date is distinct from old.expected_close_date
       or new.created_at is distinct from old.created_at then
      raise exception 'mcp_field_not_allowed' using errcode = '42501';
    end if;
  end if;

  insert into public.mcp_write_counts (user_id, day, writes)
  values (v_user, current_date, 1)
  on conflict (user_id, day) do update set writes = public.mcp_write_counts.writes + 1
  returning writes into v_writes;
  delete from public.mcp_write_counts where user_id = v_user and day < current_date - 2;
  if v_writes > public.mcp_daily_write_limit() then
    raise exception 'mcp_daily_limit' using errcode = '54000';
  end if;
  return new;
end; $$;
revoke execute on function public.mcp_guard_write() from public, anon, authenticated;

create trigger contacts_mcp_guard before insert on public.contacts
  for each row execute function public.mcp_guard_write();
create trigger activities_mcp_guard before insert on public.activities
  for each row execute function public.mcp_guard_write();
create trigger opps_mcp_guard before update on public.opportunities
  for each row execute function public.mcp_guard_write();

-- =========================================================
-- 4. Journal : chaque écriture de Claude est notée (sans nom ni contenu)
-- =========================================================
create or replace function public.mcp_log_write() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_oauth_client() then return null; end if;
  insert into public.mcp_audit_log (user_id, client_id, tool, object_type, object_id)
  values (
    auth.uid(),
    auth.jwt() ->> 'client_id',
    coalesce(nullif(current_setting('mcp.tool', true), ''), 'claude') || ':' || lower(tg_op),
    case tg_table_name when 'contacts' then 'contact' when 'activities' then 'activity' else 'opportunity' end,
    new.id
  );
  delete from public.mcp_audit_log where user_id = auth.uid() and created_at < now() - interval '90 days';
  return null;
end; $$;
revoke execute on function public.mcp_log_write() from public, anon, authenticated;

create trigger contacts_mcp_log after insert on public.contacts
  for each row execute function public.mcp_log_write();
create trigger activities_mcp_log after insert on public.activities
  for each row execute function public.mcp_log_write();
create trigger opps_mcp_log after update on public.opportunities
  for each row execute function public.mcp_log_write();

-- Le journal se remplit tout seul : l'ancienne fonction d'écriture manuelle n'est plus utile.
drop function public.mcp_audit(text, text, uuid);

-- =========================================================
-- 5. Changer d'étape en une seule transaction (raison obligatoire pour Perdu)
-- =========================================================
create or replace function public.mcp_move_opportunity(
  p_opportunity_id uuid,
  p_stage_id uuid,
  p_lost_reason public.lost_reason default null
) returns public.opportunities
language plpgsql security invoker set search_path = '' as $$
declare
  v_kind public.stage_kind;
  v_opp public.opportunities;
begin
  perform set_config('mcp.tool', 'move_opportunity', true);
  select kind into v_kind from public.stages where id = p_stage_id;
  if not found then raise exception 'stage_not_found'; end if;
  if v_kind = 'lost' and p_lost_reason is null then raise exception 'lost_reason_required'; end if;
  v_opp := public.move_opportunity_to_stage(p_opportunity_id, p_stage_id);
  if v_kind = 'lost' then
    update public.opportunities set lost_reason = p_lost_reason where id = v_opp.id
    returning * into v_opp;
  end if;
  return v_opp;
end; $$;
revoke execute on function public.mcp_move_opportunity(uuid, uuid, public.lost_reason) from public, anon;
grant execute on function public.mcp_move_opportunity(uuid, uuid, public.lost_reason) to authenticated;

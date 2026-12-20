-- CRM Freelance — Connecteur Claude (serveur MCP), phase 1 : lecture seule.
-- À exécuter une fois dans Supabase, APRÈS 0003_language.sql : SQL Editor → New query → coller → Run.
-- Sans risque pour l'app : rien ne change pour les connexions normales du CRM.
--
-- Un jeton donné à Claude (OAuth 2.1 Server de Supabase) porte un `client_id` et un `session_id`.
-- Les politiques ci-dessous sont RESTRICTIVES : elles s'ajoutent aux politiques « own » existantes
-- (chacun ne voit que ses lignes) et ne s'appliquent qu'aux jetons qui portent un `client_id`.

-- =========================================================
-- 1. Qui appelle ?
-- =========================================================
-- Vrai si la requête vient d'une appli connectée par OAuth (Claude), et non de l'app du CRM.
create or replace function public.is_oauth_client() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'client_id', '') <> ''
$$;

-- Vrai pour l'app du CRM ; pour Claude, vrai seulement si l'accès n'a pas été révoqué.
-- (Un jeton reste signé jusqu'à son expiration : c'est la session qui dit s'il est encore valable.)
create or replace function public.oauth_session_alive() returns boolean
language sql stable security definer set search_path = '' as $$
  select not public.is_oauth_client()
      or exists (
        select 1 from auth.sessions s
        where s.id = nullif(auth.jwt() ->> 'session_id', '')::uuid
          and s.user_id = auth.uid()
      )
$$;
revoke execute on function public.oauth_session_alive() from public, anon;
grant execute on function public.oauth_session_alive() to authenticated;

-- =========================================================
-- 2. Claude : lecture seule, et rien après une révocation
-- =========================================================
do $$
declare t text;
begin
  foreach t in array array['profiles', 'stages', 'contacts', 'opportunities', 'activities', 'message_templates'] loop
    execute format(
      'create policy "oauth: session alive" on public.%I as restrictive for select to authenticated
         using ((select public.oauth_session_alive()))', t);
    execute format(
      'create policy "oauth: no insert" on public.%I as restrictive for insert to authenticated
         with check (not (select public.is_oauth_client()))', t);
    execute format(
      'create policy "oauth: no update" on public.%I as restrictive for update to authenticated
         using (not (select public.is_oauth_client()))', t);
    execute format(
      'create policy "oauth: no delete" on public.%I as restrictive for delete to authenticated
         using (not (select public.is_oauth_client()))', t);
  end loop;
end $$;

-- =========================================================
-- 3. Limite de débit (60 appels par minute et par compte)
-- =========================================================
create table public.mcp_rate_limits (
  user_id uuid not null references auth.users (id) on delete cascade,
  window_start timestamptz not null,
  calls int not null default 0,
  primary key (user_id, window_start)
);
alter table public.mcp_rate_limits enable row level security;
-- Aucune politique : seules les fonctions ci-dessous (security definer) y accèdent.

-- =========================================================
-- 4. Journal des écritures faites par Claude (rempli en phase 2)
-- =========================================================
create table public.mcp_audit_log (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id text not null,
  tool text not null check (char_length(tool) between 1 and 60),
  object_type text not null check (object_type in ('contact', 'opportunity', 'activity')),
  object_id uuid,
  created_at timestamptz not null default now()
);
create index mcp_audit_log_user on public.mcp_audit_log (user_id, created_at desc);
alter table public.mcp_audit_log enable row level security;
create policy "own audit log" on public.mcp_audit_log
  for select using ((select auth.uid()) = user_id);
grant select on public.mcp_audit_log to authenticated;
-- Pas d'insert / update / delete pour personne : on écrit seulement via public.mcp_audit().

-- =========================================================
-- 5. Début de chaque appel du serveur MCP
-- =========================================================
-- Vérifie que l'appel vient bien de Claude, que l'accès n'est pas révoqué, et applique la
-- limite de débit. Renvoie 'ok', 'not_oauth', 'revoked' ou 'rate_limited'.
create or replace function public.mcp_begin(p_limit int default 60) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_window timestamptz := date_trunc('minute', now());
  v_calls int;
begin
  if v_user is null or not public.is_oauth_client() then return 'not_oauth'; end if;
  if not public.oauth_session_alive() then return 'revoked'; end if;

  insert into public.mcp_rate_limits (user_id, window_start, calls)
  values (v_user, v_window, 1)
  on conflict (user_id, window_start) do update set calls = public.mcp_rate_limits.calls + 1
  returning calls into v_calls;

  -- Ménage : les fenêtres passées de ce compte ne servent plus.
  delete from public.mcp_rate_limits where user_id = v_user and window_start < v_window - interval '1 hour';

  if v_calls > greatest(1, least(p_limit, 600)) then return 'rate_limited'; end if;
  return 'ok';
end; $$;
revoke execute on function public.mcp_begin(int) from public, anon;
grant execute on function public.mcp_begin(int) to authenticated;

-- Note une écriture faite par Claude (phase 2). Pas de nom, pas de contenu : l'outil et l'objet.
create or replace function public.mcp_audit(p_tool text, p_object_type text, p_object_id uuid)
returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.is_oauth_client() then raise exception 'not_oauth'; end if;
  insert into public.mcp_audit_log (user_id, client_id, tool, object_type, object_id)
  values (auth.uid(), auth.jwt() ->> 'client_id', p_tool, p_object_type, p_object_id);
  -- On ne garde que 90 jours.
  delete from public.mcp_audit_log where user_id = auth.uid() and created_at < now() - interval '90 days';
end; $$;
revoke execute on function public.mcp_audit(text, text, uuid) from public, anon;
grant execute on function public.mcp_audit(text, text, uuid) to authenticated;

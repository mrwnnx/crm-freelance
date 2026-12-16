-- CRM Freelance — V2 (docs/SPEC_V2.md §2)
-- À exécuter une fois dans Supabase, APRÈS 0001_init.sql : SQL Editor → New query → coller → Run.

-- =========================================================
-- 1. Modèles de messages
-- =========================================================
create type public.template_channel as enum ('whatsapp', 'email');

create table public.message_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  channel public.template_channel not null,
  subject text check (subject is null or char_length(subject) <= 200),
  body text not null check (char_length(body) between 1 and 2000),
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index message_templates_user on public.message_templates (user_id, channel, position);

alter table public.message_templates enable row level security;
create policy "own templates" on public.message_templates
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create trigger message_templates_touch before update on public.message_templates
  for each row execute function public.touch_updated_at();

grant select, insert, update, delete on public.message_templates to authenticated;

-- Modèles par défaut d'un utilisateur (appelée à l'inscription et ci-dessous pour les comptes existants).
create or replace function public.seed_default_templates(p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.message_templates (user_id, name, channel, subject, body, position) values
    (p_user_id, 'Relance après devis', 'whatsapp', null,
     'Bonjour {{prenom}}, j’espère que vous allez bien ! Je reviens vers vous au sujet du devis pour {{projet}} ({{montant}}). Avez-vous eu le temps d’y jeter un œil ? Je reste disponible pour en parler. {{mon_prenom}}', 0),
    (p_user_id, 'Relance après un silence', 'whatsapp', null,
     'Bonjour {{prenom}}, je me permets de revenir vers vous pour {{projet}}. Est-ce que le projet est toujours d’actualité de votre côté ? {{mon_prenom}}', 1),
    (p_user_id, 'Avant de conclure', 'whatsapp', null,
     'Bonjour {{prenom}}, pour lancer {{projet}} dans les temps, il me faudrait votre accord cette semaine. On s’appelle 10 minutes pour régler les derniers détails ? {{mon_prenom}}', 2),
    (p_user_id, 'Premier contact', 'whatsapp', null,
     'Bonjour {{prenom}}, c’est {{mon_prenom}}. Merci pour votre message ! Pour bien comprendre votre besoin, est-ce qu’on peut prévoir un court appel cette semaine ?', 3),
    (p_user_id, 'Relance après devis', 'email', 'Votre devis pour {{projet}}',
     'Bonjour {{prenom}},

J’espère que vous allez bien. Je reviens vers vous au sujet du devis pour {{projet}} ({{montant}}).

Avez-vous eu le temps de le consulter ? Je suis disponible pour en discuter ou l’ajuster si besoin.

Belle journée,
{{mon_prenom}}', 0),
    (p_user_id, 'Relance après un silence', 'email', '{{projet}} : toujours d’actualité ?',
     'Bonjour {{prenom}},

Je me permets de revenir vers vous concernant {{projet}}. Le projet est-il toujours d’actualité de votre côté ?

Si le moment n’est pas le bon, dites-le-moi simplement : je reviendrai vers vous plus tard.

Belle journée,
{{mon_prenom}}', 1);
end; $$;
revoke execute on function public.seed_default_templates(uuid) from public, anon, authenticated;

-- Comptes existants
select public.seed_default_templates(u.id)
from auth.users u
where not exists (select 1 from public.message_templates t where t.user_id = u.id);

-- Nouveaux comptes : profil + étapes + modèles
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, first_name)
  values (new.id, nullif(new.raw_user_meta_data ->> 'first_name', ''));

  insert into public.stages (user_id, name, position, kind, default_probability) values
    (new.id, 'Prospect',        0, 'open', 10),
    (new.id, 'Premier échange', 1, 'open', 25),
    (new.id, 'Devis envoyé',    2, 'open', 50),
    (new.id, 'Négociation',     3, 'open', 75),
    (new.id, 'Gagné',           4, 'won', 100),
    (new.id, 'Perdu',           5, 'lost',  0);

  perform public.seed_default_templates(new.id);
  return new;
end; $$;

-- =========================================================
-- 2. Objectif, charges, jours travaillés
-- =========================================================
alter table public.profiles
  add column monthly_goal_minor bigint check (monthly_goal_minor is null or monthly_goal_minor >= 0),
  add column monthly_charges_minor bigint check (monthly_charges_minor is null or monthly_charges_minor >= 0),
  add column working_days_per_month int not null default 20 check (working_days_per_month between 1 and 31);

-- =========================================================
-- 3. Raison de perte
-- =========================================================
create type public.lost_reason as enum ('price', 'timing', 'competitor', 'no_answer', 'not_a_fit', 'other');
alter table public.opportunities add column lost_reason public.lost_reason;

create or replace function public.move_opportunity_to_stage(p_opportunity_id uuid, p_stage_id uuid)
returns public.opportunities
language plpgsql security invoker set search_path = '' as $$
declare
  v_opp public.opportunities;
  v_old public.stages;
  v_new public.stages;
begin
  select * into v_opp from public.opportunities where id = p_opportunity_id for update;
  if not found then raise exception 'opportunity_not_found'; end if;
  select * into v_old from public.stages where id = v_opp.stage_id;
  select * into v_new from public.stages where id = p_stage_id and user_id = v_opp.user_id;
  if not found then raise exception 'stage_not_found'; end if;
  if v_old.id = v_new.id then return v_opp; end if;

  update public.opportunities set
    stage_id = v_new.id,
    probability = case
      when v_new.kind = 'won'  then 100
      when v_new.kind = 'lost' then 0
      when v_opp.probability_overridden and v_old.kind = 'open' then v_opp.probability
      else v_new.default_probability end,
    probability_overridden = case when v_new.kind = 'open' and v_old.kind = 'open' then v_opp.probability_overridden else false end,
    won_at  = case when v_new.kind = 'won'  then now() else null end,
    lost_at = case when v_new.kind = 'lost' then now() else null end,
    lost_reason = null,
    next_action_date = case when v_new.kind = 'open' then v_opp.next_action_date else null end,
    next_action_note = case when v_new.kind = 'open' then v_opp.next_action_note else null end
  where id = v_opp.id
  returning * into v_opp;

  insert into public.activities (user_id, contact_id, opportunity_id, type, note, auto)
  values (v_opp.user_id, v_opp.contact_id, v_opp.id, 'stage_change', v_old.name || ' → ' || v_new.name, true);

  return v_opp;
end; $$;

-- =========================================================
-- 4. Réordonner les étapes (une transaction, RLS appliquée)
-- =========================================================
create or replace function public.reorder_stages(p_stage_ids uuid[]) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  update public.stages s
  set position = t.ord - 1
  from unnest(p_stage_ids) with ordinality as t(id, ord)
  where s.id = t.id;
end; $$;
grant execute on function public.reorder_stages(uuid[]) to authenticated;
revoke execute on function public.reorder_stages(uuid[]) from anon, public;

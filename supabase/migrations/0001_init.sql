-- CRM Freelance — schéma initial du MVP (Supabase / PostgreSQL)
-- À exécuter une fois dans Supabase : SQL Editor → New query → coller → Run.
-- Chaque utilisateur ne voit QUE ses propres données (Row Level Security).

-- =========================================================
-- 1. Types
-- =========================================================
create type public.stage_kind as enum ('open', 'won', 'lost');
create type public.contact_source as enum (
  'instagram', 'linkedin', 'facebook', 'tiktok', 'bouche_a_oreille',
  'site_web', 'evenement', 'email', 'autre'
);
create type public.activity_type as enum ('call', 'whatsapp', 'email', 'meeting', 'note', 'stage_change', 'created');
create type public.activity_outcome as enum ('interested', 'no_answer', 'refused');

-- =========================================================
-- 2. Tables
-- =========================================================
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text,
  default_currency text not null default 'TND',
  default_country_code text not null default '216',
  follow_up_default_days int not null default 3 check (follow_up_default_days between 1 and 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.stages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  position int not null,
  kind public.stage_kind not null default 'open',
  default_probability int not null check (default_probability between 0 and 100),
  created_at timestamptz not null default now()
);
-- Exactement une étape « Gagné » et une « Perdu » par utilisateur
create unique index stages_one_won_lost on public.stages (user_id, kind) where kind in ('won', 'lost');
create index stages_user_position on public.stages (user_id, position);

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  company text,
  phone text,
  email text,
  source public.contact_source not null default 'autre',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index contacts_user_name on public.contacts (user_id, name);
create index contacts_user_email on public.contacts (user_id, lower(email));

create table public.opportunities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  contact_id uuid not null references public.contacts (id) on delete cascade,
  stage_id uuid not null references public.stages (id) on delete restrict,
  title text not null check (char_length(title) between 1 and 120),
  amount_minor bigint not null default 0 check (amount_minor >= 0), -- TND : millimes (3 décimales)
  currency text not null default 'TND',
  probability int not null check (probability between 0 and 100),
  probability_overridden boolean not null default false,
  expected_close_date date,
  next_action_date date,          -- null = pas de relance prévue
  next_action_note text,
  won_at timestamptz,
  lost_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index opps_user_stage on public.opportunities (user_id, stage_id);
create index opps_user_next_action on public.opportunities (user_id, next_action_date);
create index opps_contact on public.opportunities (contact_id);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  contact_id uuid not null references public.contacts (id) on delete cascade,
  opportunity_id uuid references public.opportunities (id) on delete set null,
  type public.activity_type not null,
  outcome public.activity_outcome,
  note text,
  occurred_at timestamptz not null default now(),
  auto boolean not null default false,
  created_at timestamptz not null default now()
);
create index activities_contact on public.activities (contact_id, occurred_at desc);
create index activities_opp on public.activities (opportunity_id, occurred_at desc);

-- =========================================================
-- 3. Sécurité : Row Level Security
-- =========================================================
alter table public.profiles enable row level security;
alter table public.stages enable row level security;
alter table public.contacts enable row level security;
alter table public.opportunities enable row level security;
alter table public.activities enable row level security;

create policy "own profile" on public.profiles
  for all using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "own stages" on public.stages
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own contacts" on public.contacts
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own opportunities" on public.opportunities
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own activities" on public.activities
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- =========================================================
-- 4. updated_at automatique
-- =========================================================
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger contacts_touch before update on public.contacts for each row execute function public.touch_updated_at();
create trigger opps_touch before update on public.opportunities for each row execute function public.touch_updated_at();

-- =========================================================
-- 5. Nouvel utilisateur : profil + 6 étapes par défaut
-- =========================================================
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
  return new;
end; $$;

create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- =========================================================
-- 6. Changer d'étape (règles métier, en une transaction)
-- =========================================================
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
    next_action_date = case when v_new.kind = 'open' then v_opp.next_action_date else null end,
    next_action_note = case when v_new.kind = 'open' then v_opp.next_action_note else null end
  where id = v_opp.id
  returning * into v_opp;

  insert into public.activities (user_id, contact_id, opportunity_id, type, note, auto)
  values (v_opp.user_id, v_opp.contact_id, v_opp.id, 'stage_change', v_old.name || ' → ' || v_new.name, true);

  return v_opp;
end; $$;

-- =========================================================
-- 7. Accès API (la RLS limite toujours chaque utilisateur à ses lignes)
-- =========================================================
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.stages, public.contacts, public.opportunities, public.activities to authenticated;
grant execute on function public.move_opportunity_to_stage(uuid, uuid) to authenticated;
revoke execute on function public.move_opportunity_to_stage(uuid, uuid) from anon, public;

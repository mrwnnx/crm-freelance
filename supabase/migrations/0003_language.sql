-- =========================================================
-- Langue de l'interface (fr, en, ar). Vide = pas encore choisie :
-- le CRM pose la question à la première connexion.
-- =========================================================
alter table public.profiles
  add column language text check (language in ('fr', 'en', 'ar'));

comment on column public.profiles.language is
  'Langue de l''interface : fr, en ou ar. null = pas encore choisie.';

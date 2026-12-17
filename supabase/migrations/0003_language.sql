-- CRM Freelance — Langue de l'interface (fr, en, ar)
-- À exécuter une fois dans Supabase, APRÈS 0002_v2.sql : SQL Editor → New query → coller → Run.
-- Sans risque pour les données : ajoute une colonne vide, rien n'est modifié ni supprimé.

-- null = pas encore choisie : le CRM pose la question à la prochaine connexion.
alter table public.profiles
  add column if not exists language text
  check (language is null or language in ('fr', 'en', 'ar'));

comment on column public.profiles.language is
  'Langue de l''interface : fr, en ou ar. null tant que l''utilisateur ne l''a pas choisie.';

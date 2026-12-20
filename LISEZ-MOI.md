# CRM Freelance — Kit de démarrage pour Claude Code

Ce dossier contient tout ce qu'il faut pour que Claude Code construise le MVP du CRM **dans le cloud**, pendant que ton Mac est fermé.

| Fichier | Rôle |
| --- | --- |
| `CLAUDE.md` | Les règles que Claude Code lit à chaque session |
| `docs/SPEC_MVP.md` | Ce qu'on construit : périmètre, architecture, règles métier, 6 phases |
| `docs/DESIGN.md` | Le design system tiré de Figma (couleurs clair/sombre, typo, composants) |
| `docs/ecrans/` | 19 captures Figma des écrans du MVP (desktop, fenêtres, mobile) |
| `supabase/migrations/0001_init.sql` | La base de données, prête à coller dans Supabase |
| `PROMPTS.md` | Les prompts à coller, phase par phase |
| `.env.example` | Les 2 variables à renseigner |
| `docs/SPEC_V1_COMPLETE_reference.md` | L'ancienne spec complète, pour les mises à jour après le MVP |

**Coût : 0 DT.** GitHub, Supabase (plan Free) et Vercel (plan Hobby) sont gratuits à cette échelle.

---

## Étape 1 — Mettre le kit sur GitHub (10 min)

**Option A, dans le navigateur (le plus simple)**
1. Sur github.com : **New repository** → nom `crm-freelance` → **Public** → coche **Add a README file** → **Create repository**.
2. Dans le dépôt : **Add file → Upload files** → glisse **le contenu** du dossier `crm-freelance-kit` (pas le dossier lui-même) → **Commit changes**.

**Option B, avec Claude Code** : ouvre ce dossier dans Claude Code desktop en session locale et colle le **Prompt 0** de `PROMPTS.md`.

## Étape 2 — Créer la base Supabase (15 min)

1. supabase.com → **New project** → nom `crm-freelance`, mot de passe de base de données fort (garde-le), région **Central EU (Frankfurt)** → **Create new project**.
2. **SQL Editor → New query** → colle tout `supabase/migrations/0001_init.sql` → **Run**. Message attendu : « Success. No rows returned ». Fais de même, dans l'ordre, avec `0002_v2.sql`, `0003_language.sql`, `0004_mcp.sql` puis `0005_mcp_writes.sql` (une seule fois chacun).
3. Note les clés : **Project Settings → API** (ou **API Keys**) : *Project URL* et la clé publique *anon* / *publishable*. Ne partage jamais la clé *service_role* / *secret*.
4. **Authentication → Sign In / Providers → Email** : laisse **Confirm email** activé.
5. **Important pour la masterclass** : l'envoi d'emails intégré à Supabase est limité à quelques emails par heure. Avec 30 participants qui s'inscrivent en même temps, les emails de confirmation ne partiront pas. Branche un service d'envoi gratuit :
   - crée un compte sur resend.com (3 000 emails/mois gratuits), vérifie ton domaine (ex. `thespace.academy`), crée une clé API ;
   - dans Supabase : **Authentication → Emails → SMTP Settings** → **Enable Custom SMTP** → hôte `smtp.resend.com`, port `465`, utilisateur `resend`, mot de passe = la clé API, expéditeur `crm@thespace.academy`.
6. Optionnel : **Authentication → Emails → Templates** pour traduire les emails de confirmation et de mot de passe en français.

## Étape 3 — Construire avec Claude Code dans le cloud (1 phase par session)

1. Ouvre **Claude desktop → Code**.
2. Dans la barre du prompt, clique sur le **sélecteur d'environnement** (la première commande) → choisis un environnement **Cloud**. Si tu n'en as pas : **New environment → Cloud → Add environment** (le réseau par défaut suffit, il autorise npm).
3. Sélectionne le dépôt `crm-freelance` (connecte GitHub si on te le demande).
4. Colle le **Prompt 1** de `PROMPTS.md` → **Entrée**. Tu peux fermer ton Mac : la session continue et tu suis l'avancement sur claude.ai/code ou dans l'app mobile Claude.
5. À la fin, Claude pousse une branche `phase-1-socle`. Clique **Create PR**, regarde le résumé, puis sur GitHub **Merge pull request**.
6. Recommence avec le Prompt 2, puis 3… **une phase à la fois**, toujours dans une nouvelle session.

> Si Claude Code s'arrête ou se trompe, réponds-lui dans la même session (« continue », ou décris le problème). Pour un bug plus tard, utilise le prompt « corriger un bug » en bas de `PROMPTS.md`.

## Étape 4 — Mettre en ligne sur Vercel (10 min, après la phase 1)

1. vercel.com → **Add New… → Project** → importe `crm-freelance`.
2. **Environment Variables** : `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (valeurs de l'étape 2.3) → **Deploy**.
3. Copie l'adresse du site (ex. `crm-freelance.vercel.app`, ou un sous-domaine `crm.thespace.academy` via **Settings → Domains**).
4. Dans Supabase : **Authentication → URL Configuration** → **Site URL** = l'adresse du site ; **Redirect URLs** : ajoute `https://<ton-adresse>/**`.
5. Désormais, **chaque merge sur `main` met le site à jour** pour tous les utilisateurs. Vercel crée aussi un lien d'aperçu pour chaque pull request : teste dessus avant de fusionner.

## Planning conseillé jusqu'à la masterclass

| Date | À faire |
| --- | --- |
| Mer. 16 – jeu. 17 déc. | Étapes 1 et 2, phase 1, Vercel |
| Ven. 18 – sam. 19 déc. | Phases 2 et 3 |
| Dim. 20 – lun. 21 déc. | Phases 4 et 5 |
| Mar. 22 – mer. 23 déc. | Phase 6, tests sur téléphone avec 2–3 personnes |
| Jeu. 24 déc. | Gel : plus de nouvelles fonctionnalités, seulement des corrections |

## Les mises à jour après la masterclass

Ordre conseillé (règles déjà écrites dans `docs/SPEC_V1_COMPLETE_reference.md`) : modèles WhatsApp/email → tableau de bord + objectif + charges + TJM → gestion des étapes → import CSV/Excel → recherche rapide → vues Contacts → raison de perte → Google Agenda → Gmail/Outlook. Pour chacune : une session cloud, un prompt du type « Lis CLAUDE.md et la section §… de la spec de référence, adapte-la à l'architecture Supabase, et réalise la fonctionnalité X ».

À savoir : sur le plan Free, Supabase met le projet en pause après 7 jours **sans aucune activité**. Avec des utilisateurs actifs, ça n'arrive pas ; sinon, un clic sur **Restore** le relance.

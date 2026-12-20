# CRM Freelance

Un CRM minimaliste pour les freelances (designers, développeurs…) : tes **contacts**, ton **pipeline** d'opportunités et tes **relances du jour**, au même endroit. Simple, en français, sur ordinateur comme sur téléphone, en thème clair ou sombre.

Offert par [Space Academy](https://thespace.academy) aux participants de la masterclass vente (26–27 décembre 2026). Code open source sous licence MIT.

**Démo :** _lien Vercel à ajouter après le premier déploiement_ (crée ton compte gratuit, tes données ne sont visibles que par toi).

![Écran Aujourd'hui : relances en retard, du jour et de la semaine](docs/captures/aujourdhui.png)

| Pipeline (glisser-déposer) | Fiche opportunité, thème sombre |
| --- | --- |
| ![Pipeline en colonnes](docs/captures/pipeline.png) | ![Fiche opportunité en thème sombre](docs/captures/opportunite-sombre.png) |

| Sur téléphone | |
| --- | --- |
| ![Aujourd'hui sur téléphone](docs/captures/mobile-aujourdhui.png) | ![Pipeline sur téléphone](docs/captures/mobile-pipeline.png) |

_Les captures utilisent des données d'exemple._

## Ce que fait l'application

- **Connexion** : « Se connecter avec mon compte Space » pour les participants du cours Sales de Space Academy ou, si elle n'est pas configurée, email + mot de passe (voir [`docs/CONNEXION_SPACE.md`](docs/CONNEXION_SPACE.md)).
- **Aujourd'hui** : les relances en retard, du jour et de la semaine. « Fait » enregistre l'échange et propose la prochaine relance ; « Reporter » la décale. WhatsApp et email en un clic.
- **Pipeline** : tes opportunités par étape (Prospect → Premier échange → Devis envoyé → Négociation → Gagné / Perdu), à déplacer à la souris, au doigt ou au clavier. Une opportunité gagnée fait passer le contact en « Client » ; une opportunité perdue garde sa raison (trop cher, pas le bon moment…) et peut revenir dans « Aujourd'hui » 6 mois plus tard.
- **Contacts** : recherche, filtre Clients / Prospects, détection des doublons, import depuis un fichier CSV (modèle téléchargeable, aperçu, doublons ignorés), fiche avec opportunités et historique des échanges.
- **Modèles de messages** : WhatsApp ou email pré-rempli (prénom, projet, montant…), l'échange est ajouté à l'historique et la prochaine relance proposée.
- **Appli installable** : sur l'écran d'accueil (Android, ordinateur, iPhone via Safari), pastille du nombre de relances en retard sur l'icône, rappel du jour en notification si tu l'actives.
- **Tableau de bord** : CA signé, CA en cours pondéré, taux de conversion, sources, objectif du mois avec repères Charges / Objectif et TJM à viser.
- **Réglages** : prénom, devise par défaut (DT par défaut), délai de relance, étapes du pipeline (renommer, probabilité, ajouter, réordonner, supprimer), objectif et charges, modèles de messages, appli et rappels, thème clair / sombre / système.
- **Pages légales** : conditions d'utilisation, confidentialité et mentions légales, accessibles sans compte. Les textes sont dans `src/i18n/legal.ts` : si tu déploies ta propre version, remplace-les par les tiens.

## Stack

| Rôle | Outil |
| --- | --- |
| Application | Vite · React 19 · TypeScript (strict) |
| Navigation | React Router 7 |
| Style | Tailwind CSS 4 · composants shadcn/ui (Radix) · icônes lucide-react · police Inter |
| Données | Supabase (Auth + Postgres + Row Level Security) · TanStack Query 5 |
| Formulaires | react-hook-form + zod |
| Tests | Vitest + Testing Library · Playwright |
| Outils | pnpm · Node 22 · ESLint · Prettier · GitHub Actions |
| Hébergement | Vercel |

## Démarrage local

Prérequis : **Node 22** et **pnpm** (`corepack enable` suffit pour installer pnpm).

```bash
pnpm install
```

```bash
cp .env.example .env.local
```

```bash
pnpm dev
```

L'application s'ouvre sur http://localhost:5173.

### Commandes utiles

| Commande | Effet |
| --- | --- |
| `pnpm dev` | Serveur de développement |
| `pnpm build` | Build de production dans `dist/` |
| `pnpm preview` | Sert le build de production en local |
| `pnpm lint` | ESLint + vérification Prettier |
| `pnpm format` | Formate le code avec Prettier |
| `pnpm typecheck` | Vérification TypeScript |
| `pnpm test` | Tests unitaires (Vitest) |
| `pnpm test:e2e` | Parcours de bout en bout (Playwright), voir ci-dessous |

Avant chaque pull request : `pnpm lint && pnpm typecheck && pnpm test && pnpm build` doit passer. La CI GitHub Actions lance les mêmes commandes.

## Variables d'environnement

À mettre dans `.env.local` (jamais commité) en local, et dans **Vercel → Project → Settings → Environment Variables** en production.

| Variable | Où la trouver |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase → Project Settings → API → *Project URL* |
| `VITE_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → clé publique *anon* / *publishable* |
| `VITE_SPACE_URL` (optionnel) | Adresse du site Space Academy : affiche « Se connecter avec mon compte Space » à la place de la connexion par email |
| `VITE_SPACE_CLIENT_ID` (optionnel) | Client ID créé dans WP OAuth Server (voir [`docs/CONNEXION_SPACE.md`](docs/CONNEXION_SPACE.md)) |

La clé *anon* est publique par conception : la sécurité repose sur la Row Level Security de Postgres (chaque utilisateur ne voit que ses données). **N'utilise jamais la clé `service_role` / `secret` dans le front.**

La base se crée en collant `supabase/migrations/0001_init.sql`, puis `0002_v2.sql`, puis `0003_language.sql`, puis `0004_mcp.sql`, puis `0005_mcp_writes.sql`, dans l'éditeur SQL de Supabase (chaque fichier une seule fois, dans l'ordre) (voir [`LISEZ-MOI.md`](LISEZ-MOI.md)).

## Connecteur Claude (serveur MCP)

Le CRM peut se brancher à Claude (applis Claude et Claude Code) comme **connecteur** : Claude lit tes contacts, ton pipeline, tes relances et ton tableau de bord, ajoute des prospects, note tes échanges et fait avancer tes opportunités (jamais de suppression) pour t'aider à trouver et relancer des clients. Le serveur est une fonction Vercel (`api/mcp.ts`, logique dans `src/mcp/`) ; la connexion passe par le serveur OAuth 2.1 de Supabase et la page d'accord `/autoriser-claude`. Chaque appel utilise le jeton de la personne connectée : la RLS ne montre que ses données, et la clé `service_role` n'est jamais utilisée. On retire l'accès dans **Réglages → Connexion à Claude**.

Variables côté serveur (facultatives, sinon reprises des `VITE_…`) : `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `MCP_RESOURCE_URL`, `MCP_RATE_LIMIT_PER_MINUTE` (voir `.env.example`). Mise en route, tests avec deux comptes et outils disponibles : [`docs/MCP.md`](docs/MCP.md).

Tests d'intégration (vraie base locale dans Docker, comptes A et B, révocation) — lancés aussi par la CI :

```bash
eval "$(tests/integration/supabase-start.sh)" && export SUPABASE_URL SUPABASE_ANON_KEY && pnpm test:integration
```

## Tests de bout en bout

`e2e/journeys.spec.ts` rejoue les deux parcours de [`docs/SPEC_MVP.md`](docs/SPEC_MVP.md) §8 dans un vrai navigateur :

1. inscription → créer un contact → créer une opportunité → la déplacer jusqu'à Gagné → le contact devient Client ;
2. relance en retard → « Fait » → nouvelle relance dans 3 jours.

`e2e/journeys-v2.spec.ts` rejoue le parcours V2 ([`docs/SPEC_V2.md`](docs/SPEC_V2.md)) : import CSV → message WhatsApp avec le modèle → opportunité perdue avec une raison → objectif visible sur le tableau de bord. La base de test doit avoir les migrations `0001` et `0002`.

Ils créent de vrais comptes : utilise un **projet Supabase de test**, jamais celui de production. Dans ce projet de test, désactive la confirmation d'email (*Authentication → Sign In / Providers → Email → Confirm email*), puis :

```bash
E2E_SUPABASE_URL=https://xxxx.supabase.co E2E_SUPABASE_ANON_KEY=ta-cle-anon pnpm test:e2e
```

Sans ces deux variables, les tests sont marqués « skip » (c'est le cas dans la CI).

## Déploiement

Vercel détecte Vite automatiquement ; `vercel.json` renvoie toutes les routes vers `index.html` (application monopage). Chaque merge sur `main` redéploie l'application.

## Organisation du code

```
src/
  app/          routes, AppLayout (sidebar / onglets mobiles), thème, providers
  components/   composants partagés (Avatar, PageHeader, EmptyState…)
  components/ui composants shadcn adaptés au design (Button, Dialog, Sheet…)
  features/     un dossier par écran (auth, today, pipeline, contacts…)
  i18n/fr.ts    tous les textes de l'interface
  data/         seul endroit qui appelle Supabase
  domain/       règles métier pures et testées (montants, relances, probabilités…)
  lib/          utilitaires (cn, client TanStack Query…)
e2e/            parcours Playwright
docs/           spécification, design system et captures Figma
supabase/       migrations SQL
```

## Contribuer

Les contributions sont bienvenues, surtout de la part des participants de la masterclass.

1. Ouvre une *issue* pour décrire le bug ou l'idée (écran, appareil, ce que tu attendais).
2. *Fork* le dépôt, crée une branche (`fix-…` ou `feature-…`).
3. Respecte les règles de [`CLAUDE.md`](CLAUDE.md) : textes d'interface en français dans `src/i18n/fr.ts` (tutoiement), couleurs uniquement via les variables CSS de [`docs/DESIGN.md`](docs/DESIGN.md), accès aux données seulement via `src/data/` et les hooks `src/features/*/hooks.ts`, montants en entiers (unités mineures).
4. Ajoute un test qui couvre ton changement ; `src/domain/` doit rester couvert à 100 %.
5. Vérifie que `pnpm lint && pnpm typecheck && pnpm test && pnpm build` passe, puis ouvre une *pull request*.

Ne modifie jamais une migration déjà appliquée dans `supabase/migrations/` : ajoutes-en une nouvelle.

## Licence

MIT — voir [`LICENSE`](LICENSE).

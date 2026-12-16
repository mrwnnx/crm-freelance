# CRM Freelance

Un CRM minimaliste pour les freelances (designers, développeurs…) : tes **contacts**, ton **pipeline** d'opportunités et tes **relances du jour**, au même endroit. Simple, en français, sur ordinateur comme sur téléphone, en thème clair ou sombre.

Offert par [Space Academy](https://thespace.academy) aux participants de la masterclass vente (26–27 décembre 2026). Code open source sous licence MIT.

> **État actuel : phase 1 (socle).** L'application est navigable mais les écrans sont encore vides. Le détail des phases est dans [`docs/SPEC_MVP.md`](docs/SPEC_MVP.md) §9.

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

Avant chaque pull request : `pnpm lint && pnpm typecheck && pnpm test && pnpm build` doit passer. La CI GitHub Actions lance les mêmes commandes.

## Variables d'environnement

À mettre dans `.env.local` (jamais commité) en local, et dans **Vercel → Project → Settings → Environment Variables** en production.

| Variable | Où la trouver |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase → Project Settings → API → *Project URL* |
| `VITE_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → clé publique *anon* / *publishable* |

La clé *anon* est publique par conception : la sécurité repose sur la Row Level Security de Postgres (chaque utilisateur ne voit que ses données). **N'utilise jamais la clé `service_role` / `secret` dans le front.**

La base se crée en collant `supabase/migrations/0001_init.sql` dans l'éditeur SQL de Supabase (voir [`LISEZ-MOI.md`](LISEZ-MOI.md)).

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
  lib/          utilitaires (cn, client TanStack Query…)
docs/           spécification, design system et captures Figma
supabase/       migrations SQL
```

Règles du projet pour contribuer (et pour Claude Code) : voir [`CLAUDE.md`](CLAUDE.md).

## Licence

MIT — voir [`LICENSE`](LICENSE).

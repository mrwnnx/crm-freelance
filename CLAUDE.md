# CLAUDE.md — CRM Freelance (MVP en ligne)

Tu développes **CRM Freelance**, un CRM minimaliste pour freelances (designers, devs), offert aux participants de la masterclass vente Space Academy (26–27 décembre 2026). Interface **en français**, code et noms techniques **en anglais**.

## Documents à lire AVANT de coder
1. `docs/SPEC_MVP.md` — périmètre, architecture, règles métier, phases. **Source de vérité.**
2. `docs/DESIGN.md` — tokens (couleurs, typo, espacements), composants, règles visuelles, liens Figma.
3. `docs/ecrans/` — captures Figma de chaque écran du MVP. Reproduis-les fidèlement.
4. `supabase/migrations/` — schéma de la base. Ne jamais modifier une migration déjà appliquée : en créer une nouvelle.
5. `docs/SPEC_V2.md` — périmètre et règles de la V2 (« relancer mieux, gagner plus »), phases V2.1 à V2.4.
6. `docs/SPEC_V1_COMPLETE_reference.md` — ancienne spec complète (version sans serveur). **Seulement** pour les règles des fonctionnalités futures ; elle ne décrit PAS l'architecture actuelle (plus de Dexie/IndexedDB, plus de sauvegarde JSON).

## Stack (ne pas changer sans demander)
Vite + React 19 + TypeScript strict · React Router 7 · Tailwind CSS 4 · shadcn/ui · lucide-react · Supabase (`@supabase/supabase-js` v2 : Auth + Postgres + RLS) · TanStack Query 5 · react-hook-form + zod · @dnd-kit · date-fns (locale `fr`) · Vitest + Testing Library · Playwright · pnpm · Node 22 · déploiement Vercel.

## Règles
- **Une phase = une branche = une pull request.** Ne fais que la phase demandée. Termine par : `pnpm lint && pnpm typecheck && pnpm test && pnpm build` tous verts, puis commit + push.
- `src/domain/` = fonctions pures, sans React ni Supabase, testées (montants, dates de relance, statut contact, probabilité).
- Accès aux données **uniquement** via `src/data/*.ts` (fonctions qui appellent Supabase) + hooks TanStack Query dans `src/features/*/hooks.ts`. Jamais d'appel Supabase dans un composant.
- Ne jamais filtrer par `user_id` côté client pour la sécurité : la RLS s'en charge. Ne jamais utiliser la clé `service_role` dans le front.
- Clés lues depuis `import.meta.env.VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`. Aucun secret dans le code.
- Argent : entier en unités mineures (`amount_minor`, TND = 3 décimales). Jamais de flottant. Format : `Intl.NumberFormat('fr-TN')` → « 2 400 DT ».
- Dates de relance : type `date` (YYYY-MM-DD), comparées dans le fuseau local de l'utilisateur.
- Tous les textes d'interface dans `src/i18n/` : `fr.ts` (référence), `en.ts` (et `ar.ts`), même type `Messages` : une clé oubliée casse le typecheck. Tutoiement, ton simple et chaleureux.
- Dans le code, lire les textes via `texts` (`import { texts } from '@/i18n'`), jamais au chargement d'un module (ex. `const label = texts.nav.today` hors fonction) : la langue peut changer sans recharger. `const t = texts.pipeline` est permis. Test : `src/i18n/moduleScope.test.ts`.
- Montants et dates affichés : passer par `src/lib/format.ts` (langue active), pas directement par `src/domain/money.ts`.
- Couleurs uniquement via les variables CSS de `docs/DESIGN.md` (clair + sombre). Aucune couleur en dur.
- Mobile d'abord : barre d'onglets en bas < 1024 px, sidebar ≥ 1024 px. Cibles tactiles ≥ 44 px.
- Accessibilité : focus visible (anneau bleu `--info`), `aria-label` sur les boutons icônes, kanban utilisable au clavier.
- Les captures contiennent des **données d'exemple** (noms, montants, dates) : ne les code pas en dur. Le bandeau « Dernière sauvegarde » et le texte « Données sur cet appareil » viennent de l'ancienne version sans serveur : **ne pas les reproduire** (afficher l'email de l'utilisateur à la place).
- Si l'outil Figma (MCP) est disponible dans ta session, tu peux lire les nœuds listés dans `docs/DESIGN.md`. Sinon, les captures et les tokens suffisent.
- En cas de doute sur le produit, choisis l'option la plus simple et note-la dans la description de la PR.

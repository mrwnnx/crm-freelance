# Prompts à coller dans Claude Code

Règle : **une phase = une nouvelle session cloud**. Attends la fin de la phase, vérifie, fusionne la pull request, puis lance la suivante.

---

## Prompt 0 — Créer le dépôt GitHub (session **locale**, sur ton Mac, une seule fois)

> À utiliser si tu préfères que Claude Code crée le dépôt à ta place. Sinon, suis l'option A du LISEZ-MOI (téléversement dans le navigateur).
> Dans Claude Code desktop : ouvre le dossier `crm-freelance-kit` en session locale, puis colle :

```
Ce dossier contient le kit de démarrage du projet CRM Freelance (CLAUDE.md, docs/, supabase/, PROMPTS.md).
1. Vérifie que git et la CLI GitHub (gh) sont installés et que je suis connecté (`gh auth status`). Si ce n'est pas le cas, explique-moi en 3 lignes comment faire, puis arrête-toi.
2. Ajoute un .gitignore pour un projet Vite/Node (node_modules, dist, .env, .env.local, .DS_Store, playwright-report, test-results).
3. Ajoute un fichier LICENSE (MIT, « Space Academy », 2026).
4. Initialise git sur la branche main, fais un premier commit « chore: kit de démarrage ».
5. Crée le dépôt public `crm-freelance` sur mon compte GitHub avec `gh repo create crm-freelance --public --source=. --push`.
6. Donne-moi l'URL du dépôt.
Ne crée aucun code d'application : c'est le rôle des phases suivantes.
```

---

## Prompt 1 — Socle (session **cloud**, dépôt `crm-freelance`)

```
Lis CLAUDE.md, puis docs/SPEC_MVP.md et docs/DESIGN.md en entier, et regarde les captures de docs/ecrans/.
Réalise uniquement la PHASE 1 (Socle) décrite dans docs/SPEC_MVP.md §9 :
- Projet Vite + React 19 + TypeScript strict avec pnpm, Tailwind CSS 4, shadcn/ui, lucide-react, React Router 7, TanStack Query, police Inter (@fontsource-variable/inter).
- Variables de couleurs clair/sombre de docs/DESIGN.md §1, typographie §2, rayons §3. Composants shadcn adaptés : Button (4 variantes + états), Input, Label, Badge, Dialog, DropdownMenu, Sheet, Toast (sonner), Tooltip.
- AppLayout fidèle aux captures : sidebar desktop, sidebar icônes en tablette, barre d'onglets + bouton « + » flottant sur mobile. Pages vides pour chaque route de SPEC_MVP §3, avec leur titre.
- src/i18n/fr.ts, ESLint + Prettier, Vitest configuré, vercel.json (réécriture SPA), .env.example, GitHub Actions (lint, typecheck, test, build).
- README en français : présentation, stack, démarrage local, variables d'environnement.
Termine par `pnpm lint && pnpm typecheck && pnpm test && pnpm build` verts, puis commit et push sur une branche `phase-1-socle`. Résume ce que tu as fait et ce que je dois vérifier.
```

## Prompt 2 — Authentification et données

```
Lis CLAUDE.md, docs/SPEC_MVP.md (§3, §4, §5.1, §5.3, §5.7, §5.8, §6) et supabase/migrations/0001_init.sql.
Réalise uniquement la PHASE 2 :
- src/lib/supabase.ts (client avec VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY), src/types/database.ts écrit à partir de la migration.
- AuthProvider (onAuthStateChange), garde de routes avec redirection vers /connexion puis retour à la page demandée.
- Les 5 écrans d'auth fidèles à docs/ecrans/desktop/01 à 04 (+ « Nouveau mot de passe » sur le même modèle), validation zod, erreurs Supabase traduites en français, état de chargement des boutons.
- Couche src/data/ (profile, stages, contacts, opportunities, activities) + hooks TanStack Query.
- src/domain/ : money, followUp, contactStatus, probability, phone avec tests Vitest couvrant 100 % (cas limites : minuit, changement de mois, TND à 3 décimales, numéros tunisiens).
- Page Réglages minimum : prénom, devise par défaut, délai de relance par défaut, thème clair/sombre/système, bouton Se déconnecter. Profil (prénom + email) en bas de la sidebar.
Sans accès à une base Supabase réelle, écris le code pour qu'il marche avec mes clés et mocke Supabase dans les tests. Tout vert, puis commit et push sur `phase-2-auth`. Liste ce que je dois tester à la main.
```

## Prompt 3 — Contacts

```
Lis CLAUDE.md et docs/SPEC_MVP.md (§5.1, §5.5, §5.6). Regarde docs/ecrans/desktop/07 et 08, fenetres/10, mobile/17, 18 et 19.
Réalise uniquement la PHASE 3 (Contacts) : liste (tableau desktop, liste mobile), recherche, filtre Tous/Clients/Prospects, statut dérivé, fenêtre Nouveau/Modifier contact (feuille sur mobile) avec préfixe +216 et avertissement de doublon, fiche contact (coordonnées, notes, opportunités liées, historique en lecture), suppression avec confirmation chiffrée et toast. États vides et de chargement.
Tout vert, puis commit et push sur `phase-3-contacts`.
```

## Prompt 4 — Opportunités et pipeline

```
Lis CLAUDE.md et docs/SPEC_MVP.md (§4, §5.2, §5.4, §5.6, §5.7). Regarde docs/ecrans/desktop/06 et 09, fenetres/11 et 14, mobile/16.
Réalise uniquement la PHASE 4 : fenêtre Nouvelle opportunité (contact avec recherche + « Créer le contact « … » », étape, montant, devise, closing prévu, prochaine relance + note), fiche opportunité (édition en place, probabilité auto/manuelle avec « Revenir à la valeur de l'étape », sélecteur d'étape, Marquer gagné), kanban @dnd-kit (souris, tactile, clavier) avec mise à jour optimiste et appel à la fonction SQL move_opportunity_to_stage, totaux par colonne, filtre 30 jours pour Gagné/Perdu, recherche, menu « … » des cartes, version mobile par onglets d'étapes. Vérifie que le contact passe en « Client » quand une opportunité est gagnée.
Tout vert, puis commit et push sur `phase-4-pipeline`.
```

## Prompt 5 — Aujourd'hui et historique

```
Lis CLAUDE.md et docs/SPEC_MVP.md (§5.3, §5.6). Regarde docs/ecrans/desktop/05, fenetres/12 et 13, mobile/15.
Réalise uniquement la PHASE 5 : vue Aujourd'hui (En retard / Aujourd'hui / Cette semaine, badge du nombre de retards dans la navigation), résumé « Pipeline en cours » à droite sur desktop, fenêtre Relance faite (échange + prochaine relance + changement d'étape optionnel, une seule sauvegarde), menu Reporter, liens wa.me et mailto simples, timeline d'historique groupée par jour sur les deux fiches, fenêtre Ajouter un échange, état vide « Rien à relancer aujourd'hui ». N'affiche pas la carte Objectif ni le bandeau de sauvegarde.
Tout vert, puis commit et push sur `phase-5-aujourdhui`.
```

## Prompt 6 — Finitions

```
Lis CLAUDE.md et docs/SPEC_MVP.md (§8, §9). Réalise uniquement la PHASE 6 :
- Passe sur chaque écran en 390 px, 1024 px et 1440 px, en clair et en sombre, et corrige les écarts avec docs/ecrans/.
- Accessibilité : focus visibles, navigation clavier complète, aria-labels, contrastes.
- États de chargement (squelettes), erreurs réseau (message + réessayer), toasts de confirmation, page 404.
- Tests Playwright des 2 parcours de SPEC_MVP §8 (skip si les variables de la base de test sont absentes).
- README finalisé : captures, lien de démo, « Offert par Space Academy », comment contribuer.
Tout vert, puis commit et push sur `phase-6-finitions`. Donne-moi une checklist de test manuel sur téléphone.
```

---

## Prompt pour corriger un bug (n'importe quand)

```
Lis CLAUDE.md. Bug : [décris ce que tu fais, ce que tu vois, ce que tu attendais, sur quel écran et quel appareil].
Trouve la cause, corrige-la, ajoute un test qui l'aurait détecté, puis commit et push sur une branche `fix-…`.
```

---

# V2 — « Relancer mieux, gagner plus »

Avant de tester la V2 : colle `supabase/migrations/0002_v2.sql` dans Supabase (SQL Editor → New query → Run), une seule fois.

## Prompt V2.1 — Modèles de messages

```
Lis CLAUDE.md et docs/SPEC_V2.md (§2, §3.1). Réalise uniquement la PHASE V2.1 : domain/templates.ts (rendu des variables, liens wa.me et mailto) testé à 100 %, couche data + hooks des modèles, fenêtre « Envoyer un message » (choix du modèle, texte éditable, ouverture WhatsApp/email, échange enregistré, prochaine relance proposée) branchée sur Aujourd'hui et les deux fiches, écran Réglages → Modèles de messages (créer, modifier, dupliquer, supprimer, réordonner, insertion de variables, aperçu).
Tout vert, puis commit et push sur `v2-1-modeles`.
```

## Prompt V2.2 — Appli installable et rappels

```
Lis CLAUDE.md et docs/SPEC_V2.md (§3.2). Réalise uniquement la PHASE V2.2 : manifest + icônes, service worker écrit à la main (pas de cache des appels Supabase), pastille du nombre de relances en retard sur l'icône, rappel du jour à l'ouverture (notification si autorisée), carte « Installer l'appli » dans Réglages (Android/ordinateur + instructions iPhone).
Tout vert, puis commit et push sur `v2-2-installable`.
```

## Prompt V2.3 — Tableau de bord

```
Lis CLAUDE.md et docs/SPEC_V2.md (§3.3). Réalise uniquement la PHASE V2.3 : domain/goals.ts et domain/dashboard.ts testés à 100 %, page /tableau-de-bord (période, CA signé, CA en cours pondéré, conversion, sources, relances en retard, barre d'objectif avec repères, TJM), réglages Objectif et charges, carte Objectif compacte sur Aujourd'hui, entrée de navigation.
Tout vert, puis commit et push sur `v2-3-tableau-de-bord`.
```

## Prompt V2.4 — Pipeline personnalisable, perte, import

```
Lis CLAUDE.md et docs/SPEC_V2.md (§3.4). Réalise uniquement la PHASE V2.4 : Réglages → Étapes du pipeline (renommer, probabilité, ajouter, réordonner avec reorder_stages, supprimer si vide), raison de perte + rappel à 6 mois et opportunités perdues à recontacter sur Aujourd'hui, import CSV de contacts (domain/csv.ts testé à 100 %, correspondance des colonnes, aperçu, doublons, modèle téléchargeable), parcours E2E V2.
Tout vert, puis commit et push sur `v2-4-pipeline`.
```

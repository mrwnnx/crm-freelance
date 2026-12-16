# CRM Freelance — Spécification du MVP en ligne

> Version : 16 décembre 2026. Objectif : MVP en ligne et testé **avant le 25 décembre 2026**, utilisé par les participants de la masterclass des 26–27 décembre.
> Remplace l'architecture « sans serveur » de `SPEC_V1_COMPLETE_reference.md`.

---

## 1. Principe

- **Une seule application en ligne**, hébergée par Space Academy (Vercel + Supabase, plans gratuits).
- Chaque freelance **crée son compte** (email + mot de passe) et ne voit **que ses propres données** (Row Level Security dans Postgres).
- Les mises à jour sont publiées par Space Academy : chaque merge sur `main` redéploie automatiquement, tout le monde a la nouvelle version.
- Code open source (licence MIT) sur GitHub.

## 2. Périmètre du MVP

**Dedans**
1. Authentification : inscription, confirmation email, connexion, mot de passe oublié, déconnexion.
2. Contacts : liste, recherche, création, modification, suppression, fiche contact. Statut **Prospect / Client dérivé** (client = au moins une opportunité gagnée).
3. Pipeline : kanban à 6 étapes par défaut, cartes déplaçables (glisser-déposer + menu « Changer d'étape »), total par colonne.
4. Opportunités : création (avec création de contact à la volée), fiche, montant, probabilité auto par étape (modifiable), prochaine relance + note.
5. Vue « Aujourd'hui » : relances en retard / aujourd'hui / cette semaine ; actions **Fait** (enregistre un échange + nouvelle relance) et **Reporter**.
6. Historique : fil des échanges sur la fiche contact et la fiche opportunité, ajout manuel d'un échange.
7. Réglages minimum : prénom, devise par défaut, délai de relance par défaut, thème clair/sombre, déconnexion.
8. Responsive desktop + mobile, thème clair et sombre.

**Plus tard (une mise à jour à la fois, dans cet ordre conseillé)**
Boutons WhatsApp / email avec modèles de messages → Tableau de bord + objectif mensuel + charges + TJM → Gestion des étapes (renommer, ajouter, réordonner) → Import CSV / Excel → Recherche rapide `/` et raccourcis → Vues Contacts (Clients, À relancer, Oubliés) → Raison de perte + rappel 6 mois → Google Agenda → Gmail / Outlook.
Les règles de ces fonctionnalités sont déjà écrites dans `SPEC_V1_COMPLETE_reference.md` (§5.7 à §5.11).

## 3. Architecture

```
Navigateur (React SPA, Vercel)
   │  supabase-js (clé publique « anon »)
   ▼
Supabase : Auth (email) + Postgres (RLS par user_id) + fonction SQL move_opportunity_to_stage
```

- Pas de serveur à écrire : toute la logique sensible est en SQL (contraintes, RLS, trigger, fonction).
- Le trigger `on_auth_user_created` crée le profil et les 6 étapes à l'inscription.
- Vercel : SPA → ajouter `vercel.json` avec une réécriture de toutes les routes vers `/index.html`.

### Structure du projet
```
src/
  main.tsx
  app/            router.tsx, AppLayout.tsx (sidebar / onglets), AuthGuard.tsx, providers.tsx
  lib/            supabase.ts (client), queryClient.ts, utils.ts
  data/           contacts.ts, opportunities.ts, stages.ts, activities.ts, profile.ts  (appels Supabase)
  domain/         money.ts, followUp.ts, contactStatus.ts, probability.ts, phone.ts   (fonctions pures + tests)
  features/
    auth/         LoginPage, SignupPage, CheckEmailPage, ForgotPasswordPage, ResetPasswordPage
    today/        TodayPage, FollowUpRow, DoneDialog, PostponeMenu
    pipeline/     PipelinePage, KanbanColumn, OpportunityCard, ChangeStageMenu
    contacts/     ContactsPage, ContactDetailPage, ContactFormDialog
    opportunities/ OpportunityDetailPage, OpportunityFormDialog
    activities/   ActivityTimeline, AddActivityDialog
    settings/     SettingsPage
  components/ui/  composants shadcn adaptés au design
  components/     Avatar, StatusBadge, MoneyText, DueBadge, EmptyState…
  i18n/fr.ts
  types/database.ts   (types générés ou écrits à la main depuis la migration)
supabase/migrations/
tests/ (unit + e2e)
```

### Routes
| Route | Écran | Accès |
| --- | --- | --- |
| `/connexion` | Connexion | public |
| `/inscription` | Créer un compte | public |
| `/verifie-ton-email` | Vérifie ta boîte mail | public |
| `/mot-de-passe-oublie` | Mot de passe oublié | public |
| `/nouveau-mot-de-passe` | Choisir un nouveau mot de passe (lien reçu par email) | public |
| `/` | Aujourd'hui | connecté |
| `/pipeline` | Pipeline | connecté |
| `/contacts` | Contacts | connecté |
| `/contacts/:id` | Fiche contact | connecté |
| `/opportunites/:id` | Fiche opportunité | connecté |
| `/reglages` | Réglages | connecté |

Un utilisateur non connecté qui ouvre une route protégée est redirigé vers `/connexion`, puis renvoyé vers la page demandée après connexion.

## 4. Données

Voir `supabase/migrations/0001_init.sql` (tables `profiles`, `stages`, `contacts`, `opportunities`, `activities`).
- `amount_minor` : TND en millimes (3 décimales), EUR/USD en centimes.
- `next_action_date` : `date` ; `null` = pas de relance.
- Étapes : exactement une `won` et une `lost` par utilisateur (index unique).
- Changer d'étape : **toujours** via `supabase.rpc('move_opportunity_to_stage', { p_opportunity_id, p_stage_id })` — la fonction applique les règles et ajoute une activité `stage_change`.

## 5. Règles métier

### 5.1 Statut d'un contact (dérivé, `domain/contactStatus.ts`)
`client` si au moins une de ses opportunités est dans une étape `won`, sinon `prospect`. Jamais stocké. Pas de champ « Statut » dans les formulaires.

### 5.2 Probabilité
- Création : `probability = stage.default_probability`, `probability_overridden = false`.
- Modification manuelle → `probability_overridden = true`, aide « Modifiée à la main · Revenir à la valeur de l'étape ».
- Changement d'étape : règles dans la fonction SQL (won = 100, lost = 0, sinon valeur de l'étape sauf si modifiée à la main).

### 5.3 Relances (`domain/followUp.ts`)
```ts
type Bucket = 'overdue' | 'today' | 'upcoming' | 'later' | 'none'
followUpBucket(nextActionDate: string | null, today: string): Bucket
// overdue : date < today · today : date = today · upcoming : today < date ≤ today + 7 · later : > today + 7
daysOverdue(date, today): number   // « En retard de 3 jours » / « En retard d'1 jour »
suggestNextDate(today, defaultDays): string
```
- Seules les opportunités d'étapes `open` avec `next_action_date` non nulle apparaissent.
- **Aujourd'hui** : 3 sections (En retard — barre rouge à gauche, plus ancienne d'abord ; Aujourd'hui — barre orange ; Cette semaine — barre grise). Ligne : avatar, contact, « projet · note de relance », échéance, boutons WhatsApp (désactivé dans le MVP ou lien `wa.me` simple), Email (lien `mailto:`), **Fait**, **Reporter**.
- **Fait** (fenêtre `docs/ecrans/fenetres/12-relance-faite.png`) : type d'échange (Appel, WhatsApp, Email, Rendez-vous, Note), résultat (Intéressé, Pas de réponse, Refus), note → crée une `activity` ; prochaine relance (Demain, Dans 3 jours = défaut, Dans 1 semaine, Pas de relance, ou date) + note ; changement d'étape optionnel. Une seule action « Enregistrer ».
- **Reporter** (menu `13-reporter.png`) : Demain, Dans 3 jours, Dans 1 semaine, Choisir une date. Ne crée pas d'activité.
- État vide : « Rien à relancer aujourd'hui » + bouton « Ajouter un contact » + lien « Voir le pipeline ».
- Résumé à droite (desktop) : « Pipeline en cours » = nombre et total par étape ouverte + CA en cours pondéré (Σ montant × probabilité). La carte « Objectif » n'est **pas** dans le MVP.

### 5.4 Pipeline
- Colonnes par `position`, en-tête : nom, nombre de cartes, total (devise par défaut ; les autres devises sont exclues du total).
- Carte : titre, « contact · entreprise », montant, probabilité, badge de relance (rouge « En retard · 3 j », orange « Aujourd'hui », gris date courte « Jeu. 17 déc. », gris « Pas de relance »). Menu « … » : Ouvrir, Changer d'étape, Supprimer.
- Glisser-déposer @dnd-kit (souris, tactile, clavier) → mise à jour optimiste puis RPC ; en cas d'erreur, retour à l'état initial + toast.
- Gagné / Perdu : filtre « 30 derniers jours » (défaut) / « Tout afficher ».
- Mobile : onglets d'étapes scrollables + liste de cartes (`docs/ecrans/mobile/16-pipeline.png`), déplacement via le menu « … ».
- Recherche par titre ou contact.

### 5.5 Contacts
- Tableau desktop : Nom (+ entreprise), Source, Statut, Téléphone, Opportunités (« 1 en cours »), Dernier échange. Liste simple sur mobile.
- La bande d'indicateurs, les vues Clients / À relancer / Oubliés et la carte de survol des captures sont **post-MVP** : dans le MVP, recherche + filtre Statut (Tous, Clients, Prospects).
- Formulaire (`10-nouveau-contact.png`) : Nom*, Entreprise, Source, Téléphone (« +216 ajouté automatiquement » si 8 chiffres), Email, Notes. Doublon : avertissement si même email ou même téléphone normalisé, avec lien « Voir la fiche » (pas de blocage).
- Suppression : confirmation qui indique le nombre d'opportunités et d'échanges supprimés avec le contact.

### 5.6 Fiches
- **Fiche contact** (`08-fiche-contact.png`) : en-tête (avatar, nom, statut, « entreprise · source · ajouté le »), boutons WhatsApp / Email / Appeler (`tel:`), modifier, « … » (supprimer). Colonnes : Coordonnées + Notes | Opportunités (+ Nouvelle opportunité) + Historique (+ Ajouter un échange).
- **Fiche opportunité** (`09-fiche-opportunite.png`) : titre, badge relance, lien contact, sélecteur d'étape (`14-changer-etape.png`), « Marquer gagné ». Encadré relance (rouge si en retard) avec Fait / Reporter. Détails éditables en place : montant, devise, probabilité, closing prévu, note de relance. Le champ « Jours estimés / TJM » est **post-MVP**. Historique à droite.

### 5.7 Montants (`domain/money.ts`)
```ts
CURRENCY_DECIMALS = { TND: 3, EUR: 2, USD: 2, MAD: 2, DZD: 2, CAD: 2, GBP: 2, AED: 2, SAR: 2 }
toMinor(2400, 'TND') === 2400000 ; formatMoney(2400000, 'TND') === '2 400 DT'
```
Affichage sans décimales si nulles. Saisie tolérante : « 2400 », « 2 400 », « 2400,5 ».

### 5.8 Téléphone (`domain/phone.ts`)
Voir §5.8 de la spec de référence (`toWhatsappDigits`) : nettoyage, 8 chiffres → préfixe pays par défaut, résultat 8–15 chiffres sinon `null`.

## 6. Authentification (Supabase Auth)
- Inscription : prénom, email, mot de passe (8 caractères min.). `signUp({ email, password, options: { data: { first_name }, emailRedirectTo: <origin>/ } })` → page « Vérifie ta boîte mail » avec « Renvoyer l'email » (`auth.resend`).
- Connexion : `signInWithPassword`. Erreurs traduites en français (identifiants incorrects, email non confirmé → proposer de renvoyer).
- Mot de passe oublié : `resetPasswordForEmail(email, { redirectTo: <origin>/nouveau-mot-de-passe })` ; page « Nouveau mot de passe » → `updateUser({ password })`.
- Session : `onAuthStateChange` dans un `AuthProvider` ; à la déconnexion, vider le cache TanStack Query.
- Pas de connexion Google dans le MVP (ajout facile ensuite).

## 7. Design
Voir `docs/DESIGN.md` et les captures `docs/ecrans/`. Direction : monochrome, encre `#141416`, fond gris `#F7F7F7`, panneau blanc arrondi, Inter.

## 8. Tests
- Vitest : 100 % de `src/domain/` (money, followUp — autour de minuit et changements de mois —, contactStatus, phone).
- Playwright (si une base Supabase de test est disponible via variables d'environnement, sinon tests marqués `skip`) : inscription → créer contact → créer opportunité → déplacer jusqu'à Gagné → contact devient Client ; relance en retard → Fait → nouvelle relance à +3 jours.
- CI GitHub Actions : lint, typecheck, test, build sur chaque PR.

## 9. Phases (une session Claude Code = une phase)
| # | Phase | Fini quand |
| --- | --- | --- |
| 1 | Socle : Vite/React/TS/Tailwind/shadcn, tokens de `DESIGN.md`, layout sidebar + onglets mobiles, routes vides, i18n, ESLint/Prettier, CI, `vercel.json`, README | App vide navigable, thème clair/sombre, CI verte |
| 2 | Auth + données : client Supabase, AuthProvider, 5 écrans d'auth, garde de routes, couche `data/`, types, `domain/` + tests, Réglages minimum | On s'inscrit, on se connecte, on se déconnecte |
| 3 | Contacts : liste, recherche, filtre, formulaire, doublons, fiche, suppression | CRUD contact complet desktop + mobile |
| 4 | Opportunités + Pipeline : formulaire, fiche, kanban drag & drop, changer d'étape, gagné/perdu | Une opportunité va de Prospect à Gagné, le contact devient Client |
| 5 | Aujourd'hui + Historique : vue relances, Fait, Reporter, timeline, ajout d'échange, états vides | Le parcours relance complet fonctionne |
| 6 | Finitions : responsive, accessibilité, états de chargement/erreur, toasts, E2E, README, test sur téléphone | Prêt pour la masterclass |

# CRM Freelance — Spécification technique V1

> Document de référence pour le développement avec Claude Code.
> Nom de travail : **CRM Freelance** (repo `crm-freelance`), le nom définitif reste à choisir.
> Date : 7 décembre 2026. Échéance : V1 en ligne et testée avant le **26 décembre 2026** (masterclass vente Space Academy).

---

## 0. Résumé

Application web **local-first**, open source (licence MIT), en français, qui aide un freelance à :
suivre ses contacts, piloter ses opportunités dans un pipeline kanban, ne rater aucune relance, et suivre son objectif mensuel par rapport à ses charges.

- Zéro installation, aucun compte : un lien, l'app s'ouvre dans le navigateur.
- Toutes les données sont stockées dans le navigateur (IndexedDB). Rien n'est envoyé sur un serveur.
- Fonctionne hors ligne (PWA, application web installable).
- Sauvegarde et restauration via un fichier JSON.

---

## 1. Stack technique

| Couche | Choix | Raison |
| --- | --- | --- |
| Build | Vite 6 | Rapide, sortie statique |
| Langage | TypeScript (mode `strict`) | Fiabilité, lisibilité pour les contributeurs |
| UI | React 19 | Écosystème, familier des contributeurs |
| Routing | React Router 7 (mode data, `createHashRouter`) | Le hash évite toute config serveur sur GitHub Pages |
| Styles | Tailwind CSS 4 | Rapide, cohérent |
| Composants | shadcn/ui (Radix) | Accessibles, copiés dans le repo, personnalisables |
| Icônes | lucide-react | Léger, cohérent avec shadcn |
| Stockage | Dexie 4 (IndexedDB) + `dexie-react-hooks` (`useLiveQuery`) | Requêtes réactives, migrations de schéma |
| État UI | Zustand (uniquement pour l'état UI éphémère : modales, filtres) | Les données métier vivent dans Dexie, pas dans Zustand |
| Formulaires | react-hook-form + zod | Validation partagée formulaires / import |
| Drag & drop | @dnd-kit/core + @dnd-kit/sortable | Kanban accessible, support tactile |
| Dates | date-fns + locale `fr` | Léger, immuable |
| Import CSV | papaparse | Standard |
| Import Excel | read-excel-file | Léger, licence MIT |
| IDs | `crypto.randomUUID()` | Natif |
| PWA | vite-plugin-pwa | Hors ligne et installable |
| Tests unitaires | Vitest + @testing-library/react + fake-indexeddb | |
| Tests E2E | Playwright | Parcours critiques |
| Qualité | ESLint (flat config) + Prettier | |
| Déploiement | GitHub Pages via GitHub Actions | Gratuit, lié au repo open source |

Aucun backend. Aucune dépendance réseau à l'exécution (polices auto-hébergées via `@fontsource`).

---

## 2. Structure du projet

```
crm-freelance/
├── CLAUDE.md                  # Règles pour Claude Code
├── README.md                  # Présentation + démarrage
├── LICENSE                    # MIT
├── CONTRIBUTING.md
├── index.html
├── vite.config.ts
├── tsconfig.json
├── .github/workflows/
│   ├── ci.yml                 # lint + typecheck + tests
│   └── deploy.yml             # build + GitHub Pages
├── public/
│   └── icons/                 # icônes PWA
├── src/
│   ├── main.tsx
│   ├── app/
│   │   ├── router.tsx
│   │   ├── AppLayout.tsx      # sidebar (desktop) / bottom nav (mobile)
│   │   └── providers.tsx
│   ├── db/
│   │   ├── schema.ts          # types TS des entités
│   │   ├── db.ts              # instance Dexie + versions/migrations
│   │   ├── seed.ts            # données par défaut (étapes, modèles, réglages)
│   │   └── demo.ts            # jeu de données de démo (option)
│   ├── domain/                # logique métier PURE, sans React ni Dexie
│   │   ├── money.ts
│   │   ├── probability.ts
│   │   ├── followUp.ts
│   │   ├── goals.ts
│   │   ├── tjm.ts
│   │   ├── dashboard.ts
│   │   ├── templates.ts
│   │   ├── phone.ts
│   │   └── backup.ts
│   ├── repositories/          # accès Dexie (CRUD + règles transactionnelles)
│   │   ├── contacts.ts
│   │   ├── opportunities.ts
│   │   ├── activities.ts
│   │   ├── stages.ts
│   │   ├── templates.ts
│   │   ├── charges.ts
│   │   └── settings.ts
│   ├── features/
│   │   ├── today/             # vue « Aujourd'hui »
│   │   ├── pipeline/          # kanban
│   │   ├── contacts/          # liste + fiche contact
│   │   ├── opportunities/     # formulaire + fiche opportunité
│   │   ├── activities/        # historique
│   │   ├── templates/         # modèles de relance
│   │   ├── goals/             # objectif, charges, TJM
│   │   ├── dashboard/
│   │   ├── backup/            # export / import / import CSV-Excel
│   │   └── settings/
│   ├── components/ui/         # composants shadcn
│   ├── components/            # composants partagés (MoneyInput, DateBadge…)
│   ├── i18n/
│   │   └── fr.ts              # TOUS les textes de l'interface
│   └── lib/
│       └── utils.ts
└── tests/
    ├── unit/
    └── e2e/
```

**Règle d'architecture** : `domain/` ne dépend de rien (fonctions pures, testées à 100 %). `repositories/` dépend de `db/` et `domain/`. Les composants n'appellent jamais Dexie directement : ils passent par les repositories et `useLiveQuery`.

---

## 3. Modèle de données

### 3.1 Conventions

- **IDs** : `string` (UUID v4).
- **Dates** :
  - horodatages : `string` ISO 8601 (`createdAt`, `updatedAt`, `occurredAt`, `wonAt`…) ;
  - dates calendaires sans heure : `string` `YYYY-MM-DD` (`nextActionDate`, `expectedCloseDate`). Toujours comparées dans le fuseau local de l'utilisateur.
- **Montants** : entier en **unités mineures** (`amountMinor`) + code devise ISO 4217. Jamais de `number` flottant pour l'argent.

```ts
// domain/money.ts
export const CURRENCY_DECIMALS: Record<CurrencyCode, number> = {
  TND: 3, EUR: 2, USD: 2, MAD: 2, DZD: 2, CAD: 2, GBP: 2, AED: 2, SAR: 2,
};
export type CurrencyCode = 'TND' | 'EUR' | 'USD' | 'MAD' | 'DZD' | 'CAD' | 'GBP' | 'AED' | 'SAR';
// toMinor(12.5, 'TND') === 12500 ; fromMinor(12500, 'TND') === 12.5
// formatMoney(12500, 'TND') === '12,500 DT' via Intl.NumberFormat('fr-TN', …)
```

### 3.2 Entités (`db/schema.ts`)

```ts
export type ContactSource =
  | 'instagram' | 'linkedin' | 'facebook' | 'tiktok'
  | 'bouche_a_oreille' | 'site_web' | 'evenement' | 'email' | 'autre';

export interface Contact {
  id: string;
  name: string;              // requis
  company?: string;
  phone?: string;            // saisi tel quel, normalisé à l'usage (voir §5.8)
  email?: string;
  source: ContactSource;     // défaut 'autre'
  notes?: string;
  createdAt: string;
  updatedAt: string;
  // PAS de champ "status" : client/prospect est DÉRIVÉ (voir §5.1)
}

export type StageKind = 'open' | 'won' | 'lost';

export interface Stage {
  id: string;
  name: string;
  order: number;             // tri croissant dans le kanban
  kind: StageKind;           // exactement 1 'won' et 1 'lost' en base
  defaultProbability: number; // 0–100 ; won = 100 et lost = 0, non modifiables
  color?: string;            // token de couleur, optionnel
}

export interface Opportunity {
  id: string;
  contactId: string;         // requis
  title: string;             // nom du projet, requis
  amountMinor: number;       // >= 0
  currency: CurrencyCode;
  estimatedDays?: number;    // si saisi avec un TJM → montant proposé
  stageId: string;
  probability: number;       // 0–100
  probabilityOverridden: boolean; // true si modifiée à la main
  expectedCloseDate?: string;     // YYYY-MM-DD
  nextActionDate?: string;        // YYYY-MM-DD ; absent = pas de relance prévue
  nextActionNote?: string;        // ex. « rappeler pour le devis »
  wonAt?: string;            // ISO, posé au passage en 'won'
  lostAt?: string;           // ISO, posé au passage en 'lost'
  createdAt: string;
  updatedAt: string;
}

export type ActivityType = 'call' | 'whatsapp' | 'email' | 'meeting' | 'note';
export type ActivityOutcome = 'interested' | 'no_answer' | 'refused';

export interface Activity {
  id: string;
  contactId: string;
  opportunityId?: string;
  type: ActivityType;
  outcome?: ActivityOutcome;
  note?: string;
  occurredAt: string;        // ISO, défaut maintenant
  auto: boolean;             // true si créée automatiquement (modèle envoyé)
  templateId?: string;
  createdAt: string;
}

export type TemplateChannel = 'whatsapp' | 'email' | 'both';

export interface MessageTemplate {
  id: string;
  name: string;
  channel: TemplateChannel;
  subject?: string;          // email uniquement
  body: string;              // avec variables {{...}} (voir §5.7)
  order: number;
  isDefault: boolean;        // fourni à l'installation (modifiable quand même)
  createdAt: string;
  updatedAt: string;
}

export interface Charge {
  id: string;
  label: string;             // ex. « Loyer », « Figma »
  amountMinor: number;       // montant MENSUEL
  createdAt: string;
}

export interface Settings {
  id: 'singleton';
  userName?: string;                 // pour la variable {{mon_nom}}
  defaultCurrency: CurrencyCode;     // défaut 'TND'
  defaultCountryCode: string;        // défaut '216' (sans +)
  monthlyGoalMinor?: number;         // objectif CA mensuel
  tjmMinor?: number;                 // optionnel
  workingDaysPerMonth: number;       // défaut 20
  followUpDefaultDays: number;       // défaut 3
  lastBackupAt?: string;             // ISO
  backupReminderDismissedAt?: string;
  onboardingDone: boolean;
  schemaVersion: number;
}
```

### 3.3 Schéma Dexie (`db/db.ts`)

```ts
db.version(1).stores({
  contacts:      'id, name, source, createdAt, updatedAt',
  opportunities: 'id, contactId, stageId, nextActionDate, wonAt, lostAt, createdAt, updatedAt',
  activities:    'id, contactId, opportunityId, occurredAt, type',
  stages:        'id, order, kind',
  templates:     'id, order',
  charges:       'id',
  settings:      'id',
});
```

- Toute évolution de schéma = nouvelle `db.version(n)` avec `.upgrade()`. Ne jamais modifier une version publiée.
- `db.on('populate')` appelle `seed.ts`.

### 3.4 Données par défaut (`db/seed.ts`)

**Étapes** :

| order | name | kind | defaultProbability |
| --- | --- | --- | --- |
| 0 | Prospect | open | 10 |
| 1 | Premier échange | open | 25 |
| 2 | Devis envoyé | open | 50 |
| 3 | Négociation | open | 75 |
| 4 | Gagné | won | 100 |
| 5 | Perdu | lost | 0 |

**Modèles de relance** (`isDefault: true`) :

1. *Premier contact* (both) : « Bonjour {{prenom}}, je suis {{mon_nom}}. … »
2. *Relance après devis* (both) : « Bonjour {{prenom}}, avez-vous pu consulter le devis pour {{projet}} ? … »
3. *Relance sans réponse* (both)
4. *Remerciement après signature* (both)

Les textes complets sont rédigés dans `seed.ts`, en français, courts (moins de 400 caractères pour WhatsApp).

**Réglages** : `defaultCurrency: 'TND'`, `defaultCountryCode: '216'`, `workingDaysPerMonth: 20`, `followUpDefaultDays: 3`, `onboardingDone: false`.

---

## 4. Écrans et routes

Navigation : sidebar à gauche sur desktop (≥ 1024 px), barre en bas sur mobile (5 entrées max).

| Route | Écran | Contenu principal |
| --- | --- | --- |
| `#/` | Aujourd'hui (accueil) | Relances en retard, du jour, à venir (7 jours) ; bandeau sauvegarde |
| `#/pipeline` | Pipeline | Kanban des opportunités par étape |
| `#/contacts` | Contacts | Liste, recherche, filtre par source et statut dérivé |
| `#/contacts/:id` | Fiche contact | Infos, opportunités liées, historique, actions rapides |
| `#/opportunities/:id` | Fiche opportunité | Détails, relance, historique filtré, modèles |
| `#/dashboard` | Tableau de bord | KPI, barre objectif/charges |
| `#/templates` | Modèles | Liste, création, édition |
| `#/settings` | Réglages | Profil, devise, étapes, objectif, charges, TJM, sauvegarde, import |

Création rapide : bouton global « + » (raccourci clavier `N`) → menu « Contact » / « Opportunité ».

### 4.1 Onboarding (premier lancement, `onboardingDone === false`)

3 étapes, toutes passables :
1. Prénom (pour `{{mon_nom}}`) et devise.
2. Objectif mensuel et charges (optionnel).
3. TJM (optionnel) et jours travaillés par mois.
Bouton secondaire : « Charger des données de démo » (`db/demo.ts`, 8 contacts, 10 opportunités, activités variées).

---

## 5. Règles métier détaillées

Toutes les fonctions ci-dessous sont dans `src/domain/`, pures, et testées.

### 5.1 Statut d'un contact (dérivé)

```ts
// Un contact est « client » s'il a au moins une opportunité dans une étape kind='won'.
// Sinon il est « prospect ».
export function contactStatus(opps: Opportunity[], stages: Stage[]): 'client' | 'prospect';
```
Aucun stockage : calculé à l'affichage.

### 5.2 Pipeline et changement d'étape

Repository `opportunities.moveToStage(oppId, stageId)` dans **une transaction Dexie** :
1. Mettre à jour `stageId`.
2. Si `probabilityOverridden === false` → `probability = stage.defaultProbability`.
3. Si `stage.kind === 'won'` → `probability = 100`, `wonAt = now`, `lostAt = undefined`, `nextActionDate = undefined`.
4. Si `stage.kind === 'lost'` → `probability = 0`, `lostAt = now`, `wonAt = undefined`, `nextActionDate = undefined`.
5. Si on sort de `won`/`lost` vers `open` → effacer `wonAt`/`lostAt`, recalculer la probabilité (règle 2).
6. `updatedAt = now`.

Modification manuelle de la probabilité → `probabilityOverridden = true`. Bouton « Revenir à la valeur de l'étape » → `false` + recalcul.

**Gestion des étapes (Réglages)** :
- Renommer, réordonner (drag & drop), changer la probabilité par défaut, ajouter une étape `open`.
- Les étapes `won` et `lost` : renommables, **non supprimables**, probabilité verrouillée, toujours affichées en dernier.
- Suppression d'une étape `open` contenant des opportunités → modale obligatoire : choisir l'étape de destination, puis déplacement en transaction.
- Il doit toujours rester au moins une étape `open`.

**Kanban** :
- Colonnes triées par `order`. Chaque colonne affiche le nombre de cartes et le total des montants (devise par défaut).
- Carte : titre, nom du contact, montant, badge de relance (rouge si en retard, orange si aujourd'hui).
- Drag & drop avec @dnd-kit (souris, tactile, clavier). Sur mobile : colonnes en scroll horizontal avec snap.
- Les colonnes Gagné/Perdu n'affichent que les 30 derniers jours par défaut (filtre « Tout afficher »).

### 5.3 Probabilité

```ts
export function effectiveProbability(opp: Opportunity, stage: Stage): number;
// open → opp.probability ; won → 100 ; lost → 0
```

### 5.4 Relances (`domain/followUp.ts`)

```ts
export type FollowUpBucket = 'overdue' | 'today' | 'upcoming' | 'later' | 'none';
export function followUpBucket(nextActionDate: string | undefined, today: string): FollowUpBucket;
// overdue : date < today ; today : date === today ; upcoming : today < date <= today+7 ; later : > today+7
export function suggestNextDate(today: string, defaultDays: number): string; // today + defaultDays
```

- Seules les opportunités d'étapes `open` apparaissent dans les relances.
- **Vue « Aujourd'hui »** : trois sections (En retard, en rouge, triées de la plus ancienne ; Aujourd'hui ; Cette semaine). Chaque ligne : contact, projet, note de relance, nombre de jours de retard, boutons « WhatsApp », « Email », « Fait », « Reporter ».
- **Action « Fait »** → modale :
  1. Type d'échange (appel, WhatsApp, email, rendez-vous, note) et résultat (intéressé, pas de réponse, refus), note optionnelle → crée une `Activity`.
  2. Prochaine relance : date pré-remplie à `today + followUpDefaultDays` (modifiable, ou « Pas de relance »), note pré-remplie vide.
  3. Optionnel : changer l'étape dans la même modale.
- **Action « Reporter »** : +1 jour, +3 jours, +1 semaine, date personnalisée. Ne crée pas d'activité.
- Empty state de la vue : « Aucune relance aujourd'hui. » + lien vers le pipeline.

### 5.5 Historique (`Activity`)

- Ajout manuel depuis la fiche contact ou opportunité : type, résultat optionnel, note, date (défaut maintenant, modifiable pour saisir un échange passé).
- **Création automatique** quand l'utilisateur envoie un message via un modèle (§5.7) : `type` = canal, `auto = true`, `templateId`, `note` = nom du modèle. Résultat vide, modifiable ensuite.
- Affichage en fil chronologique décroissant, groupé par jour (« Aujourd'hui », « Hier », « 3 déc. 2026 »). Icône par type, pastille couleur par résultat.
- Édition et suppression possibles (confirmation pour la suppression).

### 5.6 Opportunités : montant et TJM

- Formulaire : titre, contact (combobox avec recherche + « Créer un contact »), étape, montant, devise, jours estimés, date de closing prévue, prochaine relance + note.
- Si `settings.tjmMinor` est défini et que l'utilisateur saisit `estimatedDays` :
  - montant proposé = `estimatedDays × tjmMinor` (si devise identique à la devise par défaut) ;
  - le champ montant est pré-rempli mais reste éditable ; un texte d'aide affiche le calcul (« 5 j × 250 DT = 1 250 DT »).
- Validation zod : `title` non vide, `contactId` requis, `amountMinor >= 0`, `probability` entier 0–100, `estimatedDays` > 0 avec au plus une décimale.

### 5.7 Modèles de relance (`domain/templates.ts`)

Variables supportées :

| Variable | Valeur |
| --- | --- |
| `{{prenom}}` | Premier mot de `contact.name` |
| `{{nom_complet}}` | `contact.name` |
| `{{entreprise}}` | `contact.company` ou vide |
| `{{projet}}` | `opportunity.title` ou vide |
| `{{montant}}` | montant formaté de l'opportunité |
| `{{mon_nom}}` | `settings.userName` |

```ts
export function renderTemplate(body: string, ctx: TemplateContext): string;
// Variable inconnue → laissée telle quelle. Variable vide → chaîne vide, puis espaces doubles nettoyés.
export function whatsappUrl(phoneE164Digits: string, text: string): string;
// https://wa.me/<digits>?text=<encodeURIComponent(text)>
export function mailtoUrl(email: string, subject: string, body: string): string;
```

Parcours :
1. Depuis une relance ou une fiche, bouton « WhatsApp » ou « Email » → choix du modèle (filtré par canal).
2. Aperçu du message rendu, **éditable** avant envoi.
3. « Ouvrir WhatsApp » / « Ouvrir l'email » → `window.open(url, '_blank')` et création de l'activité automatique.
4. Puis proposition directe de la prochaine relance (même étape 2 que « Fait »).

Si le contact n'a pas de téléphone (ou d'email), le bouton correspondant est désactivé avec une infobulle.

Écran Modèles : liste triable, création, édition (avec insertion de variables en un clic), duplication, suppression, aperçu avec un contact fictif.

### 5.8 Téléphone (`domain/phone.ts`)

```ts
export function toWhatsappDigits(raw: string, defaultCountryCode: string): string | null;
// Supprime espaces, tirets, points, parenthèses.
// '+216 20 123 456' → '21620123456' ; '0021620123456' → '21620123456'
// '20123456' (8 chiffres, sans indicatif) → defaultCountryCode + numéro → '21620123456'
// Un numéro commençant par '0' local (ex. France '06…') → retirer le 0 et préfixer l'indicatif par défaut.
// Résultat hors 8–15 chiffres → null.
```

### 5.9 Objectif mensuel, charges, TJM (`domain/goals.ts`, `domain/tjm.ts`)

Toutes les sommes se font dans la **devise par défaut** ; les opportunités dans une autre devise sont exclues des totaux et signalées (« 2 opportunités en EUR non comptées »).

```ts
breakEvenMinor   = Σ charges.amountMinor                      // seuil de rentabilité mensuel
wonThisMonthMinor = Σ amountMinor des opportunités dont wonAt ∈ mois courant (local)
goalProgress     = wonThisMonthMinor / monthlyGoalMinor       // borné visuellement à 100 %, valeur réelle affichée
chargesCovered   = wonThisMonthMinor >= breakEvenMinor
remainingMinor   = max(0, monthlyGoalMinor - wonThisMonthMinor)

avgDealMinor = moyenne des montants gagnés sur les 6 derniers mois
             | sinon moyenne des opportunités ouvertes
             | sinon undefined
dealsRemaining = avgDealMinor ? ceil(remainingMinor / avgDealMinor) : undefined   // masqué si undefined

minTjmMinor    = ceil(breakEvenMinor / workingDaysPerMonth)          // TJM minimum pour couvrir les charges
goalTjmMinor   = ceil(monthlyGoalMinor / workingDaysPerMonth)        // TJM pour atteindre l'objectif
```

**Barre de progression** : une seule barre de 0 à max(objectif, charges), avec deux repères verticaux (« Charges couvertes » et « Objectif »). Couleurs : en dessous des charges = orange, entre charges et objectif = bleu, objectif atteint = vert.

Si aucun objectif n'est défini : carte d'invitation « Fixe ton objectif du mois ». Si aucune charge : le repère des charges est masqué.

Le TJM est **optionnel** : si l'utilisateur ne le renseigne pas, rien de lié au TJM n'apparaît, sauf une suggestion discrète dans les réglages (« Avec tes charges, ton TJM minimum serait de X »).

### 5.10 Tableau de bord (`domain/dashboard.ts`)

Filtre de période : ce mois (défaut), mois précédent, 3 derniers mois, cette année.

| Indicateur | Calcul |
| --- | --- |
| CA signé | Σ montants gagnés (`wonAt` dans la période) |
| CA en cours pondéré | Σ (montant × probabilité / 100) des opportunités `open` (indépendant de la période) |
| CA en cours brut | Σ montants des opportunités `open` (sous-titre) |
| Taux de conversion | gagnées / (gagnées + perdues), clôturées dans la période ; « — » si 0 clôture |
| Meilleure source | source avec le plus de contacts devenus clients sur la période (égalité : CA le plus élevé) ; tableau de toutes les sources (contacts, clients, CA) |
| Relances en retard | nombre, lien vers `#/` |
| Objectif | barre de §5.9 (toujours sur le mois courant) |

Pas de librairie de graphiques en V1 : cartes KPI + barres horizontales en CSS pour les sources.

### 5.11 Sauvegarde et import (`domain/backup.ts`)

**Export** :
```ts
interface BackupFile {
  app: 'crm-freelance';
  schemaVersion: number;
  exportedAt: string;
  data: { contacts; opportunities; activities; stages; templates; charges; settings };
}
```
- Fichier `crm-freelance-sauvegarde-YYYY-MM-DD.json`, téléchargé via `Blob` + lien.
- Met à jour `settings.lastBackupAt`.

**Import d'une sauvegarde** :
1. Lecture du fichier, validation zod complète (`app`, `schemaVersion` ≤ version courante, toutes les entités).
2. Si `schemaVersion` inférieure → migration en mémoire avant écriture.
3. Écran de confirmation : résumé (« 42 contacts, 30 opportunités… ») et avertissement **« Toutes les données actuelles seront remplacées »**.
4. Remplacement complet dans une seule transaction Dexie (clear puis bulkAdd).
5. Fichier invalide → message clair, aucune donnée modifiée.

**Rappel hebdomadaire** : bandeau sur la vue « Aujourd'hui » si `lastBackupAt` absent ou > 7 jours, et s'il existe au moins 1 contact. Boutons « Sauvegarder maintenant » et « Plus tard » (masque 3 jours via `backupReminderDismissedAt`).

**Import de contacts CSV / Excel** :
1. Sélection du fichier (`.csv`, `.xlsx`).
2. Détection des en-têtes ; écran de **correspondance des colonnes** (nom, entreprise, téléphone, email, source, notes), pré-remplie par correspondance approximative (« Nom », « Name », « Téléphone », « Tel »…).
3. Aperçu des 5 premières lignes et nombre de lignes valides / ignorées (nom manquant).
4. **Doublons** : un contact existant avec le même email (insensible à la casse) ou le même numéro normalisé est ignoré ; le nombre est affiché.
5. Import en `bulkAdd`, source par défaut `autre` si la valeur ne correspond à aucune source connue.

Fournir un fichier modèle téléchargeable `modele-contacts.csv`.

---

## 6. Interface et expérience

- **Langue** : tous les textes dans `src/i18n/fr.ts` (objet typé), aucune chaîne en dur dans les composants. Prépare une future traduction (anglais, arabe).
- **Formats** : dates `fr-FR` (« 7 déc. 2026 »), montants via `Intl.NumberFormat`.
- **Responsive** : mobile d'abord. Cibles tactiles ≥ 44 px.
- **Accessibilité** : navigation clavier complète, focus visible, contrastes AA, `aria-label` sur les boutons icônes, kanban utilisable au clavier (@dnd-kit KeyboardSensor).
- **Thème** : clair et sombre (suit le système, interrupteur dans les réglages). Couleurs en variables CSS.
- **Raccourcis** : `N` nouveau, `/` recherche, `G` puis `T`/`P`/`C`/`D` pour naviguer.
- **Empty states** soignés sur chaque écran avec une action principale.
- **Confirmation** avant toute suppression ; toast « Annuler » (5 s) après suppression d'un contact ou d'une opportunité.
- **Suppression d'un contact** : supprime ses opportunités et activités (cascade en transaction), après confirmation indiquant le nombre d'éléments concernés.

---

## 7. Performance et fiabilité

- Objectif : interface fluide avec 2 000 contacts, 5 000 opportunités, 20 000 activités.
- Listes longues (> 200 éléments) virtualisées (`@tanstack/react-virtual`).
- Requêtes via index Dexie (jamais de `toArray()` complet pour filtrer, sauf petites tables).
- Demander la persistance du stockage au premier lancement : `navigator.storage.persist()`, et afficher l'état dans les réglages.
- Bundle initial < 300 Ko gzip ; écrans secondaires chargés à la demande (`lazy`).
- Aucun appel réseau à l'exécution (vérifié par un test E2E).

---

## 8. Tests

**Unitaires (Vitest)** : 100 % de `src/domain/`. Cas obligatoires :
- `money` : conversions TND (3 décimales), arrondis, formatage.
- `phone` : formats tunisiens, internationaux, invalides.
- `followUp` : buckets autour de minuit, changement de mois.
- `goals` / `tjm` : sans charges, sans objectif, sans historique, devises mixtes.
- `dashboard` : taux de conversion sans clôture, égalité de sources.
- `templates` : variables manquantes, inconnues, nettoyage des espaces.
- `backup` : fichier valide, invalide, version plus ancienne.

**Repositories (Vitest + fake-indexeddb)** : `moveToStage` (toutes les transitions), suppression d'étape avec réaffectation, cascade de suppression d'un contact, import remplaçant.

**E2E (Playwright, Chromium + WebKit mobile)** :
1. Onboarding → créer un contact → créer une opportunité → la déplacer jusqu'à « Gagné » → le contact devient client → le tableau de bord se met à jour.
2. Relance en retard visible dans « Aujourd'hui » → « Fait » → nouvelle relance à +3 jours.
3. Envoi WhatsApp via modèle → activité créée automatiquement (URL `wa.me` interceptée).
4. Export → vider les données → import → données identiques.
5. Import CSV avec doublons.

CI (`ci.yml`) : `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e` sur chaque PR.

---

## 9. Déploiement et open source

- Gestionnaire de paquets : **pnpm**. Node 22 LTS.
- Scripts : `dev`, `build`, `preview`, `lint`, `typecheck`, `test`, `test:e2e`.
- `vite.config.ts` : `base: './'` pour fonctionner sous un sous-chemin GitHub Pages.
- `deploy.yml` : build sur `main` → GitHub Pages.
- **README** (en français, section anglaise courte) : capture d'écran, lien de démo, « Vos données restent dans votre navigateur », fonctionnalités, démarrage local, comment contribuer, licence MIT.
- `CONTRIBUTING.md` : conventions de commit (Conventional Commits), structure, comment lancer les tests.
- Mention discrète « Offert par Space Academy » dans le pied de page des réglages et le README.

---

## 10. Plan de développement (ordre pour Claude Code)

Chaque phase se termine par : tests verts, typecheck OK, commit.

| Phase | Contenu | Critère de fin |
| --- | --- | --- |
| 1. Socle | Vite + TS + Tailwind + shadcn + router + layout + i18n + ESLint/Prettier + CI | App vide navigable sur mobile et desktop, CI verte |
| 2. Données | Schéma Dexie, seed, `domain/` complet avec tests, repositories | 100 % des tests `domain/` verts |
| 3. Contacts | Liste, recherche, filtres, fiche, formulaire, statut dérivé | Créer / modifier / supprimer un contact |
| 4. Opportunités + Pipeline | Formulaire, fiche, kanban drag & drop, `moveToStage`, gestion des étapes | Parcours E2E 1 (hors tableau de bord) |
| 5. Relances + Historique | Vue « Aujourd'hui », « Fait », « Reporter », fil d'activités | Parcours E2E 2 |
| 6. Modèles | CRUD modèles, rendu des variables, WhatsApp / email, activité auto | Parcours E2E 3 |
| 7. Objectif, charges, TJM | Réglages, barre de progression, calcul montant par jours | Cas limites testés |
| 8. Tableau de bord | KPI, sources, filtre de période | Parcours E2E 1 complet |
| 9. Sauvegarde + import | Export / import JSON, rappel hebdo, import CSV / Excel | Parcours E2E 4 et 5 |
| 10. Finitions | Onboarding, données de démo, PWA, thème sombre, accessibilité, README, déploiement | Lighthouse ≥ 90 (perf, a11y, PWA), démo en ligne |

Échéancier indicatif : phases 1–5 avant le 14 décembre, 6–9 avant le 20 décembre, phase 10 et tests utilisateurs du 21 au 24 décembre.

---

## 11. Hors périmètre V1 (V2)

Synchronisation en ligne et comptes, connexion Gmail / Outlook, devis et factures, pièces jointes, notifications push, multi-utilisateurs, conversion automatique des devises.

## 12. Questions ouvertes

- Nom définitif de l'application et du repo.
- Identité visuelle : couleurs Space Academy ou identité propre au CRM ?
- Hébergement de la démo : GitHub Pages ou sous-domaine Space Academy ?

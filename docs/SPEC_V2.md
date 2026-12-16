# CRM Freelance — Spécification V2

> Suite du MVP (`docs/SPEC_MVP.md`, toujours valable). Thème de la V2 : **relancer mieux, gagner plus**.
> Même stack, mêmes règles (`CLAUDE.md`). Une phase = une branche = une pull request.

## 1. Périmètre

| # | Phase | Fini quand |
| --- | --- | --- |
| V2.1 | Modèles de messages de relance | Depuis une relance, on choisit un modèle, on ajuste le texte et WhatsApp / l'email s'ouvre prérempli ; l'échange est enregistré |
| V2.2 | Appli installable + rappels | L'appli s'installe sur l'écran d'accueil (Android, iPhone, ordinateur), l'icône affiche le nombre de relances en retard, rappel du jour à l'ouverture |
| V2.3 | Tableau de bord + objectif + TJM | Page Tableau de bord avec CA signé, CA en cours, conversion, sources, barre d'objectif du mois et TJM minimum |
| V2.4 | Pipeline personnalisable + perte + import | On renomme / ajoute / réordonne / supprime ses étapes, on note la raison d'une perte avec rappel à 6 mois, on importe des contacts depuis un CSV |

Hors V2 (V3) : devis et factures, assistant IA, notifications push serveur, Google Agenda, Gmail / Outlook.

## 2. Données — `supabase/migrations/0002_v2.sql`

Une seule migration pour toute la V2, à coller **une fois** dans Supabase (SQL Editor → New query → Run) avant de tester la V2.

- `message_templates` : `id`, `user_id`, `name` (1–60), `channel` (`whatsapp` | `email`), `subject` (email seulement), `body` (1–2000), `position`, `created_at`, `updated_at`. RLS « ses propres lignes ».
- Modèles par défaut créés pour chaque utilisateur (existants et nouveaux) via `public.seed_default_templates(user_id)`, appelée par `handle_new_user`.
- `profiles` : `monthly_goal_minor`, `monthly_charges_minor` (bigint ≥ 0, null = non renseigné), `working_days_per_month` (1–31, défaut 20).
- `opportunities.lost_reason` : `price` | `timing` | `competitor` | `no_answer` | `not_a_fit` | `other` (null sauf si perdue).
- `move_opportunity_to_stage` : efface `lost_reason` quand l'opportunité quitte l'étape Perdu.
- `reorder_stages(ids uuid[])` : renumérote les positions dans l'ordre donné, en une transaction (RLS appliquée).

## 3. Règles métier

### 3.1 Modèles de messages (`domain/templates.ts`)

Variables (insérables en un clic dans l'éditeur) :

| Variable | Valeur |
| --- | --- |
| `{{prenom}}` | premier mot du nom du contact |
| `{{nom_complet}}` | nom du contact |
| `{{entreprise}}` | entreprise du contact, ou vide |
| `{{projet}}` | titre de l'opportunité, ou vide |
| `{{montant}}` | montant formaté (« 2 400 DT »), vide si 0 |
| `{{mon_prenom}}` | prénom du profil |

- Variable inconnue : laissée telle quelle. Variable vide : remplacée par rien, puis espaces doubles et espaces avant ponctuation nettoyés, parenthèses vides retirées.
- WhatsApp : `https://wa.me/<chiffres>?text=<encodeURIComponent(texte)>` (numéro via `domain/phone.ts`).
- Email : `mailto:<email>?subject=…&body=…` (encodage `encodeURIComponent`).

Parcours :
1. Sur une relance (Aujourd'hui, fiche opportunité, fiche contact), les boutons WhatsApp / Email ouvrent la fenêtre **Envoyer un message** : liste des modèles du canal, aperçu rendu **éditable**, objet éditable pour l'email.
2. « Ouvrir WhatsApp » / « Ouvrir l'email » ouvre le lien et enregistre un échange (`whatsapp` ou `email`, note = début du message).
3. Puis la fenêtre propose directement « Prochaine relance » (mêmes puces que « Fait »), ou « Plus tard » pour fermer sans changer la relance.
4. Bouton désactivé avec infobulle si le contact n'a pas de téléphone / d'email.

Écran **Réglages → Modèles de messages** : liste par canal, créer, modifier, dupliquer, supprimer (confirmation), réordonner (haut/bas), aperçu avec un contact fictif.

### 3.2 Appli installable et rappels

- `manifest.webmanifest` (nom, icônes 192/512 + maskable, couleurs du thème, `display: standalone`, `start_url: /`).
- Service worker écrit à la main (`public/sw.js`) : met en cache l'enveloppe de l'appli, réseau d'abord pour les pages, jamais de cache pour les appels Supabase. Enregistré seulement en production.
- **Pastille sur l'icône** (`navigator.setAppBadge`) = nombre de relances en retard, mise à jour quand ce nombre change ; effacée à 0. Ignorée si non supportée.
- **Rappel du jour** : à la première ouverture de la journée, s'il y a des relances en retard ou du jour, notification système si l'utilisateur l'a autorisée (Réglages → « Rappel du jour »), sinon rien. Mémorisé dans `localStorage` (une fois par jour).
- Réglages → carte **Installer l'appli** : bouton d'installation (événement `beforeinstallprompt`) ou instructions iPhone (Partager → Sur l'écran d'accueil). Masquée si déjà installée.
- Les vraies notifications push (appli fermée) demandent un serveur : V3.

### 3.3 Tableau de bord (`domain/dashboard.ts`, `domain/goals.ts`)

Route `/tableau-de-bord`, entrée « Tableau de bord » dans la navigation (sidebar et onglets mobiles). Sommes dans la **devise par défaut** uniquement ; les autres devises sont exclues et signalées (« 2 opportunités en EUR non comptées »).

Période : ce mois (défaut), mois précédent, 3 derniers mois, cette année (fuseau local).

| Indicateur | Calcul |
| --- | --- |
| CA signé | Σ montants gagnés (`won_at` dans la période) |
| CA en cours pondéré | Σ montant × probabilité / 100 des opportunités ouvertes (hors période), sous-titre = brut |
| Taux de conversion | gagnées / (gagnées + perdues) clôturées dans la période ; « — » si aucune |
| Sources | par source : contacts créés, devenus clients, CA signé (période) ; barres CSS |
| Relances en retard | nombre, lien vers Aujourd'hui |

Objectif du mois (toujours le mois courant) :
```
wonThisMonth   = Σ montants gagnés ce mois
progress       = wonThisMonth / goal          (barre bornée à 100 %, valeur réelle affichée)
remaining      = max(0, goal − wonThisMonth)
avgDeal        = moyenne des gains des 6 derniers mois | sinon des opportunités ouvertes | sinon rien
dealsRemaining = ceil(remaining / avgDeal)    (masqué si avgDeal absent)
minTjm         = ceil(charges / workingDays)  (TJM pour couvrir les charges)
goalTjm        = ceil(goal / workingDays)     (TJM pour atteindre l'objectif)
```
Barre unique de 0 à max(objectif, charges), repères « Charges » et « Objectif ». Couleur : sous les charges `--warning`, entre charges et objectif `--info`, objectif atteint `--success`. Sans objectif : carte « Fixe ton objectif du mois ». Sans charges : pas de repère charges ni de TJM minimum.

Réglages → « Objectif et charges » : objectif mensuel, charges mensuelles, jours travaillés par mois.

Une carte « Objectif du mois » compacte s'ajoute sur Aujourd'hui (colonne de droite, desktop) quand un objectif est défini.

### 3.4 Pipeline personnalisable, perte, import

**Étapes** (Réglages → « Étapes du pipeline ») :
- Étapes ouvertes : renommer (1–40 caractères), changer la probabilité par défaut (0–100), ajouter (avant Gagné), monter / descendre (`reorder_stages`), supprimer **seulement si vide** (sinon message « Déplace d'abord ses N opportunités »). Au moins une étape ouverte.
- Gagné et Perdu : renommables, non déplaçables, non supprimables, toujours à la fin.

**Raison de perte** : passer une opportunité en Perdu ouvre une confirmation avec la raison (puces : Trop cher, Pas le bon moment, Concurrent, Plus de réponse, Pas pour moi, Autre ; optionnelle) et une case « Me rappeler dans 6 mois » (cochée par défaut). Si cochée : `next_action_date` = aujourd'hui + 6 mois, note « Reprendre contact ».
- Les opportunités **perdues** avec une date de relance apparaissent sur Aujourd'hui comme les autres (libellé « Perdue · à recontacter »), et leur « Fait » propose de rouvrir l'opportunité (choix d'une étape ouverte).
- La raison s'affiche sur la fiche et sur la carte (« Perdue · Trop cher »).

**Import CSV** (Contacts → « Importer ») :
1. Fichier `.csv` (séparateur `,` ou `;` détecté, UTF-8, guillemets gérés). Excel : « Enregistrer sous → CSV ».
2. Correspondance des colonnes (Nom*, Entreprise, Téléphone, Email, Source, Notes), pré-remplie par en-têtes proches (« Nom », « Name », « Téléphone », « Tel », « Mobile », « E-mail »…).
3. Aperçu des 5 premières lignes ; compte des lignes valides, ignorées (sans nom) et doublons (même email insensible à la casse ou même numéro normalisé, dans la base ou dans le fichier).
4. Import par lots de 100 ; source inconnue → `autre`. Toast « 42 contacts importés ».
5. Lien « Télécharger le modèle » (`modele-contacts.csv`). Limite : 2 000 lignes.

## 4. Tests

- `src/domain/` reste couvert à 100 % (templates, goals, dashboard, csv, stages).
- Tests d'écran Vitest pour chaque parcours ci-dessus (backend factice `src/test/fakeDb.ts`).
- Playwright : le parcours « relance → modèle WhatsApp → prochaine relance » s'ajoute à `e2e/journeys.spec.ts` (skip sans base de test).

## 5. Choix simples (à revoir après retours)

- Charges = un seul montant mensuel (pas de liste détaillée).
- Import CSV seulement (pas de `.xlsx` : Excel exporte en CSV, et on évite une dépendance lourde).
- Rappel du jour local (à l'ouverture), pas de push serveur.

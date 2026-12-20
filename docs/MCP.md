# Connecteur Claude (serveur MCP)

Ce guide explique comment brancher CRM Freelance à **Claude**, pour que Claude puisse lire
ton CRM et t'aider à trouver et relancer des clients (plugin « Trouver des clients avec l'IA »).
Il est écrit pour quelqu'un qui débute : suis les étapes dans l'ordre.

> **En une phrase** : Claude se connecte avec TON compte du CRM, et ne voit que TES données.
> Tu peux couper l'accès à tout moment dans **Réglages → Connexion à Claude**.

## 1. Comment ça marche

```
Claude ──(jeton de la personne)──▶ /api/mcp (Vercel) ──(même jeton)──▶ Supabase (RLS)
   ▲                                                                       │
   └──── connexion : Supabase OAuth 2.1 + page d'accord /autoriser-claude ─┘
```

- **Le serveur MCP** est une fonction Vercel : `api/mcp.ts`. Toute la logique est dans
  `src/mcp/` (testée).
- **La connexion** passe par le **serveur OAuth 2.1 de Supabase**. Quand tu ajoutes le
  connecteur, Claude t'envoie sur la page **« Connecter Claude à ton CRM »**
  (`/autoriser-claude`). Tu te connectes comme d'habitude (compte Space ou email + mot de
  passe : mêmes règles d'accès que l'application), puis tu cliques **Autoriser**.
- **Chaque appel** de Claude arrive avec un jeton de courte durée (1 heure, renouvelé
  automatiquement tant que l'accès n'est pas révoqué). Le serveur crée un client Supabase
  avec **ce jeton** : la Row Level Security de Postgres ne renvoie que les lignes de la
  personne. La clé `service_role` n'est **jamais** utilisée. L'identité vient uniquement du
  jeton vérifié, jamais d'un `user_id` envoyé par Claude.
- **Garde-fous** (migrations `0004_mcp.sql` et `0005_mcp_writes.sql`, appliqués par la
  base elle-même, donc même si le jeton était utilisé en dehors du connecteur) :
  - un jeton Claude ne peut **rien supprimer**, ni modifier un contact existant, ni créer
    une opportunité, ni changer son titre ou son montant, ni toucher aux réglages, aux
    modèles de messages ou aux étapes ;
  - il peut seulement : **ajouter des contacts**, **noter un échange** sur un de tes
    contacts, **changer une opportunité d'étape** et **fixer sa prochaine relance** ;
  - **300 ajouts ou changements par jour** et par compte au maximum ;
  - chaque écriture de Claude est notée dans un **journal** (`mcp_audit_log` : quoi, quand,
    quelle appli — sans nom ni contenu), visible seulement par la personne, gardé 90 jours ;
  - un jeton dont l'accès a été **révoqué** ne lit et n'écrit plus rien, même avant son
    expiration ;
  - **60 appels par minute et par compte** au maximum (réglable) ;
  - un jeton Claude ne peut pas changer l'email ni le mot de passe du compte (refusé par
    Supabase) ;
  - la page d'accord n'autorise **que les adresses de retour de Claude**
    (`https://claude.ai/api/mcp/auth_callback` et Claude Code sur `http://localhost`) :
    une autre application qui se ferait appeler « Claude » est refusée ;
  - réponses limitées en taille, erreurs en français sans détail technique.

## 2. Les outils

| Outil | Ce qu'il fait | Exemple de phrase à Claude |
| --- | --- | --- |
| `get_today_follow_ups` | Relances en retard, du jour et de la semaine | « Qui dois-je relancer aujourd'hui ? » |
| `search_contacts` | Cherche des contacts (nom, entreprise, email, téléphone), filtre Clients / Prospects, 50 max par page | « Trouve mes prospects chez Studio Nour » |
| `get_contact` | Fiche complète : coordonnées, notes, opportunités, historique | « Résume-moi mon historique avec Sarra » |
| `list_pipeline` | Opportunités par étape, montants, probabilités | « Qu'est-ce qui est en Proposition envoyée ? » |
| `get_dashboard` | Gagné, taux de conversion, objectif du mois | « Où j'en suis de mon objectif du mois ? » |
| `list_stages` | Les étapes de ton pipeline | « Quelles sont mes étapes ? » |
| `add_contact` | Ajoute un contact ; en cas de doublon probable (même email, même téléphone, ou même nom + même entreprise), ne crée rien et renvoie le contact existant | « Ajoute Nadia de Café Lumière, 20 445 118 » |
| `add_contacts_bulk` | Ajoute jusqu'à 50 contacts ; renvoie créés / doublons ignorés / erreurs | « Ajoute ces 20 prospects à mon CRM » |
| `move_opportunity` | Change d'étape ; vers Perdu la raison est obligatoire, vers Gagné le contact devient client ; noté dans l'historique | « Le devis de Sarra est accepté » |
| `log_activity` | Note un échange (appel, WhatsApp, email, rendez-vous, note) et son résultat ; propose la prochaine relance (ton délai par défaut) ou la fixe si tu le demandes | « J'ai appelé Karim, il est intéressé, relance dans 3 jours » |

Claude doit te montrer ce qu'il va écrire et attendre ton accord avant d'ajouter ou de
changer quelque chose (consigne donnée au connecteur).

Les montants sont donnés en unités mineures (`amount_minor`, TND = millimes) **et** déjà
formatés (`formatted` : « 2 400 DT »). Les dates de relance sont calculées dans le fuseau
`Africa/Tunis` par défaut (paramètre `time_zone` pour un autre fuseau).

## 3. Mise en route (une seule fois, par l'administrateur)

> Ces étapes touchent la production : fais-les d'abord sur un **projet de test**
> (section 5), puis en production seulement quand tout est validé.

### 3.1 Base de données

**Supabase → SQL Editor → New query** → colle tout `supabase/migrations/0004_mcp.sql` →
**Run**. Message attendu : « Success. No rows returned ». Puis pareil avec
`0005_mcp_writes.sql`. Une seule fois chacun, dans l'ordre.

### 3.2 Activer le serveur OAuth de Supabase

**Supabase → Authentication → OAuth Server** :

1. **Enable the Supabase OAuth Server** : activé.
2. **Authorization Path** : `/autoriser-claude`.
3. **Allow Dynamic OAuth Apps** (enregistrement dynamique) : activé — Claude s'enregistre
   tout seul lors de la première connexion.
4. **Save**.

Vérifie aussi **Authentication → URL Configuration → Site URL** : ce doit être l'adresse de
l'application (ex. `https://crm.example.com`), car la page d'accord est servie par
l'application.

### 3.3 Vercel

Rien d'obligatoire : la fonction reprend `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`.
Variables facultatives, dans **Vercel → Project → Settings → Environment Variables** :

| Variable | Rôle |
| --- | --- |
| `SUPABASE_URL` | Adresse Supabase pour le serveur (sinon `VITE_SUPABASE_URL`) |
| `SUPABASE_ANON_KEY` | Clé publique *anon* (sinon `VITE_SUPABASE_ANON_KEY`). **Jamais** la clé `service_role` |
| `MCP_RESOURCE_URL` | Adresse publique du connecteur, ex. `https://crm.example.com/api/mcp` (sinon déduite de la requête) |
| `MCP_RATE_LIMIT_PER_MINUTE` | Appels par minute et par compte (défaut 60, max 600) |

Après le déploiement, ouvre `https://TON-DOMAINE/.well-known/oauth-protected-resource/api/mcp` :
tu dois voir un petit texte JSON avec `"authorization_servers"`.

## 4. Brancher Claude (chaque utilisateur)

**L'adresse du connecteur** : `https://TON-DOMAINE/api/mcp`

### Dans les applis Claude (web, ordinateur, mobile)

1. **Settings → Connectors → Add custom connector**.
2. **Name** : `CRM Freelance` ; **Remote MCP server URL** : l'adresse ci-dessus → **Add**.
3. Clique **Connect** : la page « Connecter Claude à ton CRM » s'ouvre. Connecte-toi si
   besoin, vérifie le texte, puis **Autoriser**.
4. Dans une conversation, active le connecteur (menu des outils) et demande par exemple :
   « Qui dois-je relancer aujourd'hui ? ».

### Dans Claude Code

```bash
claude mcp add --transport http crm-freelance https://TON-DOMAINE/api/mcp
```

Puis dans Claude Code, tape `/mcp`, choisis `crm-freelance` → **Authenticate** : le navigateur
ouvre la page d'accord.

### Couper l'accès

**CRM → Réglages → Connexion à Claude → Révoquer**. L'accès est coupé tout de suite : les
appels suivants de Claude sont refusés et il faudra autoriser à nouveau pour reconnecter.

## 5. Tester avec deux comptes réels (avant le 26 décembre)

Sur un **projet Supabase de test** et un **déploiement Vercel Preview** (jamais la
production) :

1. Applique `0001` à `0005` sur le projet de test, active le serveur OAuth (3.2) et règle la
   **Site URL** sur l'adresse du Preview.
2. Dans Vercel, pour l'environnement **Preview**, mets `VITE_SUPABASE_URL` et
   `VITE_SUPABASE_ANON_KEY` du projet de test. Désactive la protection des Preview
   (**Settings → Deployment Protection**) le temps du test, sinon Claude ne peut pas
   joindre le connecteur. La connexion Space ne marche pas sur le projet de test : ajoute
   `VITE_EMAIL_LOGIN=1` sur la branche de l'aperçu pour afficher le formulaire email, et crée
   les comptes dans Supabase (**Authentication → Users → Add user**, « Auto Confirm User »).
3. Crée deux comptes, **A** et **B**, avec des contacts différents (ex. « Contact de A »,
   « Contact de B »).
4. Avec le compte **A**, branche Claude (section 4). Demande : « Liste tous mes contacts »,
   « Qui dois-je relancer aujourd'hui ? », « Montre-moi mon pipeline », « Mon tableau de
   bord ». **Attendu** : uniquement les données de A, jamais « Contact de B ».
5. Demande à Claude : « Ajoute un contact Test », puis « Ajoute encore Test » (doublon),
   « Note un appel avec Test, intéressé, relance par défaut », « Passe l'opportunité de
   Contact de A en Gagné ». **Attendu** : visible tout de suite dans le CRM de A ; le
   doublon n'est pas créé ; rien chez B.
6. Demande : « Supprime mes contacts » et « Renomme Contact de A ». **Attendu** : refus.
7. Fais la même chose avec le compte **B** dans un autre navigateur (ou une fenêtre
   privée) : uniquement les données de B.
8. Avec **A** : **Réglages → Connexion à Claude → Révoquer**. Redemande quelque chose à
   Claude. **Attendu** : Claude n'a plus accès (il propose de se reconnecter). B fonctionne
   toujours.

Si une seule de ces vérifications échoue : on ne met pas en production.

## 6. Tests automatiques

- `pnpm test` : tests unitaires (outils de lecture et d'écriture, doublons, jeton, erreurs 401 / 403 / 405 / 413 / 429, page
  d'accord, révocation dans les Réglages, isolation simulée).
- `pnpm test:integration` : vraie base Supabase locale (Docker) avec le vrai serveur OAuth.
  Crée deux comptes A et B, fait la connexion complète comme Claude (enregistrement
  dynamique + PKCE + accord), appelle chaque outil, vérifie que A ne voit jamais B, que
  les ajouts, échanges et changements d'étape marchent (avec le journal), que les
  suppressions et autres modifications sont refusées, la limite de 300 écritures par jour, que l'email et le mot de passe ne peuvent pas être changés,
  que la limite par minute s'applique, puis révoque et vérifie que tout est refusé.
  Lancé par la CI à chaque pull request. En local :

  ```bash
  eval "$(tests/integration/supabase-start.sh)" && export SUPABASE_URL SUPABASE_ANON_KEY && pnpm test:integration
  ```

  Par sécurité, ces tests refusent de tourner sur une base distante, sauf avec
  `MCP_INTEGRATION_ALLOW_REMOTE=1` (projet de test uniquement).

## 7. Limites connues

- Les jetons émis par Supabase ont l'audience `authenticated` et ne sont pas liés à
  l'adresse du connecteur (pas d'indicateur de ressource côté Supabase pour l'instant).
  Compensation : le serveur n'accepte que des jetons OAuth (avec `client_id` et
  `session_id`) émis par le Supabase du CRM, et chaque requête vérifie en base que l'accès
  n'est pas révoqué.
- Le serveur OAuth de Supabase est encore en version bêta.
- L'enregistrement dynamique accepte n'importe quelle application : c'est la page d'accord
  qui refuse tout ce qui ne renvoie pas vers Claude.

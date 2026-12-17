# Se connecter avec mon compte Space

Les participants du cours **Sales** de Space Academy se connectent au CRM avec leur compte du site Space (WordPress + Tutor LMS). C'est la seule connexion affichée : dès que `VITE_SPACE_URL` et `VITE_SPACE_CLIENT_ID` sont remplies, les écrans email + mot de passe (connexion, inscription, mot de passe oublié) disparaissent. Sans ces deux variables, le CRM garde la connexion par email.

## Comment ça marche

1. Sur l'écran de connexion, la personne clique sur **« Se connecter avec mon compte Space »**.
2. Elle arrive sur le site Space, s'y connecte si besoin, puis revient sur le CRM (`/connexion/space`).
3. La fonction Supabase `space-login` demande au site Space qui elle est et si elle est inscrite à un cours de la catégorie **Sales**.
4. Si oui, son compte CRM est créé à la première connexion (avec son prénom), puis elle est connectée. Si non, un message lui explique que le CRM est réservé au cours Sales.

Règles :
- Les **administrateurs** du site WordPress ont toujours accès (pratique pour tester).
- Un compte CRM déjà créé avec email + mot de passe **n'est pas ouvert** par le bouton Space, même avec le même email : un message l'invite à contacter Space Academy. C'est une protection, car l'email d'un compte WordPress n'est pas forcément vérifié.
- Si l'accès Sales est retiré plus tard, le compte CRM existant n'est pas supprimé. Seule la prochaine connexion par Space est refusée.

Les morceaux :

| Où | Fichier | Rôle |
|---|---|---|
| WordPress | plugin **WP OAuth Server** | Fournit la connexion (`/?oauth=authorize`, `/?oauth=token`, `/?oauth=me`) |
| WordPress | `integrations/wordpress/space-crm-access.php` | Ajoute `space_sales_access` et `first_name` à `/?oauth=me`, corrige le retour après connexion |
| Supabase | `supabase/functions/space-login/index.ts` | Vérifie le code et l'accès Sales, crée le compte, ouvre la session |
| CRM | `VITE_SPACE_URL`, `VITE_SPACE_CLIENT_ID` | Affichent le bouton Space à la place de la connexion par email |

## Mise en place (à faire une fois)

### 1. WordPress (site Space Academy)

1. **Extensions → Ajouter** : installe et active **WP OAuth Server (OAuth Authentication)**.
2. **OAuth Server → Settings** : vérifie que le type **Authorization Code** est activé.
3. **OAuth Server → Clients → Add New** :
   - Nom : `CRM Freelance`
   - Grant type : **Authorization Code**
   - Redirect URI : `https://ADRESSE-DU-CRM/connexion/space` (l'adresse Vercel du CRM)
   - Enregistre, puis note le **Client ID**. Le **Client Secret** ne se colle nulle part ailleurs que dans Supabase (étape 2).
4. Copie `integrations/wordpress/space-crm-access.php` dans `wp-content/mu-plugins/` (gestionnaire de fichiers de l'hébergeur ou FTP ; crée le dossier `mu-plugins` s'il n'existe pas). Il apparaît dans **Extensions → Extensions indispensables**.
5. **Tutor LMS → Courses → Catégories** : regarde le **slug** de la catégorie Sales. Si ce n'est pas `sales`, ajoute dans `wp-config.php` :
   ```php
   define('SPACE_CRM_COURSE_CATEGORY', 'le-slug-de-ta-categorie');
   ```

### 2. Supabase

1. **Edge Functions → Deploy a new function → Via Editor** : nom `space-login`, colle le contenu de `supabase/functions/space-login/index.ts`, puis **Deploy**.
2. Dans les détails de la fonction : désactive **Enforce JWT verification**. Les personnes ne sont pas encore connectées quand elles l'appellent ; la fonction vérifie elle-même le code auprès du site Space.
3. **Edge Functions → Secrets** : ajoute
   - `SPACE_URL` : l'adresse du site Space (ex. `https://space-academy.tn`)
   - `SPACE_CLIENT_ID` : le Client ID
   - `SPACE_CLIENT_SECRET` : le Client Secret

### 3. Vercel (et `.env.local` pour tester en local)

Ajoute `VITE_SPACE_URL` et `VITE_SPACE_CLIENT_ID` (valeurs publiques), puis redéploie. Pour tester en local, ajoute aussi `http://localhost:5173/connexion/space` comme Redirect URI du client WordPress.

### 4. Tester

1. Avec ton compte administrateur WordPress → tu dois arriver dans le CRM.
2. Avec un compte élève inscrit à un cours Sales → compte CRM créé, prénom repris.
3. Avec un compte sans cours Sales → message « Ton compte Space n'a pas encore accès à un cours Sales… ».

En cas de souci, les erreurs détaillées sont dans **Supabase → Edge Functions → space-login → Logs**.

## Bon à savoir (site Space Academy)

- Le chemin `/oauth/…` du site est déjà pris par un autre plugin (serveur OAuth du MCP), qui répond « Unknown OAuth client ». Le CRM utilise donc `/?oauth=authorize`, `/?oauth=token` et `/?oauth=me`. Le plugin `space-crm-access` (version 1.1.0 ou plus) corrige l'adresse de retour après la connexion WordPress. La version 1.2.0 montre la connexion Tutor LMS du site (`/dashboard/`, réglable avec `SPACE_CRM_LOGIN_PATH`) au lieu de la page WordPress classique.
- Le pare-feu du site bloque les adresses qui contiennent « localhost ». Pour tester sur ton ordi, lance `pnpm dev --host 127.0.0.1`, ouvre http://127.0.0.1:5173 et mets `http://127.0.0.1:5173/connexion/space` comme Redirect URI du client.

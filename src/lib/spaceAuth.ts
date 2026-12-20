/** Connexion « Se connecter avec mon compte Space » (WordPress + WP OAuth Server). */

export const SPACE_CALLBACK_PATH = '/connexion/space'
export const SPACE_STATE_KEY = 'space-login-state'
/** Page à rouvrir après la connexion Space (ex. la page d'accord pour Claude). */
export const SPACE_RETURN_KEY = 'space-login-return'

const hasControlChar = (value: string) =>
  [...value].some((c) => c.charCodeAt(0) < 0x20 || c.charCodeAt(0) === 0x7f)

/** Chemin interne sûr (« /… »), sinon null : jamais d'adresse vers un autre site. */
export function safeReturnPath(value: unknown): string | null {
  if (typeof value !== 'string' || !value.startsWith('/')) return null
  if (value.startsWith('//') || value.includes('\\') || hasControlChar(value)) return null
  if (value === '/' || value.startsWith('/connexion')) return null
  return value
}

/** Codes d'erreur renvoyés par la fonction `space-login` ou par le site Space. */
export type SpaceLoginError =
  | 'no_sales_access'
  | 'email_account_exists'
  | 'state_mismatch'
  | 'access_denied'
  | 'missing_code'
  | 'unknown'

const KNOWN: SpaceLoginError[] = [
  'no_sales_access',
  'email_account_exists',
  'state_mismatch',
  'access_denied',
  'missing_code',
]

/**
 * Bouton Space affiché seulement si l'adresse et le Client ID sont configurés, et si
 * `VITE_EMAIL_LOGIN` ne vaut pas « 1 » (aperçu de test branché sur un autre projet Supabase,
 * où la connexion Space ne peut pas marcher : on montre alors le formulaire email).
 */
export function spaceLoginEnabled(env: {
  spaceUrl?: string
  clientId?: string
  emailLogin?: string
}): boolean {
  if (env.emailLogin?.trim() === '1') return false
  return Boolean(env.spaceUrl && env.clientId)
}

export function toSpaceLoginError(code: unknown): SpaceLoginError {
  return KNOWN.includes(code as SpaceLoginError) ? (code as SpaceLoginError) : 'unknown'
}

export function buildSpaceAuthorizeUrl(params: {
  spaceUrl: string
  clientId: string
  redirectUri: string
  state: string
}): string {
  // `/?oauth=authorize` et non `/oauth/authorize` : sur le site Space, un autre plugin
  // (serveur OAuth du MCP) occupe déjà le chemin `/oauth/…`.
  const url = new URL('/', params.spaceUrl)
  url.searchParams.set('oauth', 'authorize')
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('client_id', params.clientId)
  url.searchParams.set('redirect_uri', params.redirectUri)
  url.searchParams.set('state', params.state)
  return url.toString()
}

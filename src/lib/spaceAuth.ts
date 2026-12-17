/** Connexion « Se connecter avec mon compte Space » (WordPress + WP OAuth Server). */

export const SPACE_CALLBACK_PATH = '/connexion/space'
export const SPACE_STATE_KEY = 'space-login-state'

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

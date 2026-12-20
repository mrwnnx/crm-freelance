/**
 * Page d'accord pour Claude : à qui a-t-on le droit de renvoyer le code d'autorisation ?
 *
 * N'importe qui peut enregistrer une appli auprès du serveur OAuth (enregistrement dynamique),
 * avec le nom « Claude » et une adresse de retour vers son propre site. On n'accepte donc
 * QUE les adresses de retour de Claude :
 * - les applis Claude (web, ordinateur, mobile) : https://claude.ai/api/mcp/auth_callback ;
 * - Claude Code sur l'ordinateur de la personne : http://localhost:<port>/callback.
 * Tout le reste est refusé, même si l'appli s'appelle « Claude ».
 */

const CLAUDE_CALLBACKS = new Set([
  'https://claude.ai/api/mcp/auth_callback',
  'https://claude.com/api/mcp/auth_callback',
])

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1'])

export type ClaudeClientKind = 'claude_app' | 'claude_code'

/** Quel client Claude correspond à cette adresse de retour, ou null si elle est refusée. */
export function claudeClientKind(redirectUri: string): ClaudeClientKind | null {
  let url: URL
  try {
    url = new URL(redirectUri)
  } catch {
    return null
  }
  if (url.username || url.password || url.hash) return null
  const base = `${url.protocol}//${url.host}${url.pathname}`
  if (CLAUDE_CALLBACKS.has(base) && url.port === '') return 'claude_app'
  if (
    url.protocol === 'http:' &&
    LOOPBACK_HOSTS.has(url.hostname) &&
    url.port !== '' &&
    url.pathname === '/callback'
  ) {
    return 'claude_code'
  }
  return null
}

export function isAllowedClaudeRedirect(redirectUri: string): boolean {
  return claudeClientKind(redirectUri) !== null
}

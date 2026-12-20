/**
 * Lecture du jeton envoyé par Claude. On ne fait confiance qu'à ce qui est vérifié :
 * - ici, la forme du jeton, son émetteur, son `client_id` et son expiration ;
 * - puis Supabase vérifie la signature à chaque requête (PostgREST) et `mcp_begin()`
 *   vérifie que l'accès n'a pas été révoqué.
 * L'identité de l'utilisateur vient du jeton (`sub`), jamais d'un paramètre envoyé par Claude.
 */

export type TokenClaims = {
  sub: string
  clientId: string
  sessionId: string
  expiresAt: number
  scopes: string[]
}

export type TokenCheck =
  { ok: true; token: string; claims: TokenClaims } | { ok: false; reason: 'missing' | 'invalid' }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function decodePayload(token: string): Record<string, unknown> | null {
  const [, payload, ...rest] = token.split('.')
  if (payload === undefined || rest.length !== 1) return null
  try {
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    const value: unknown = JSON.parse(json)
    return value && typeof value === 'object' ? (value as Record<string, unknown>) : null
  } catch {
    return null
  }
}

export function readBearer(header: string | null): string | null {
  if (!header) return null
  const match = /^Bearer\s+([A-Za-z0-9._~+/=-]+)$/i.exec(header.trim())
  return match?.[1] ?? null
}

/** Vérifie la forme du jeton (pas sa signature : Supabase s'en charge à chaque requête). */
export function checkToken(
  authorization: string | null,
  issuer: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): TokenCheck {
  if (!authorization?.trim()) return { ok: false, reason: 'missing' }
  const token = readBearer(authorization)
  if (!token) return { ok: false, reason: 'invalid' }
  const p = decodePayload(token)
  if (!p) return { ok: false, reason: 'invalid' }
  const sub = typeof p.sub === 'string' ? p.sub : ''
  const clientId = typeof p.client_id === 'string' ? p.client_id : ''
  const sessionId = typeof p.session_id === 'string' ? p.session_id : ''
  const exp = typeof p.exp === 'number' ? p.exp : 0
  if (
    p.iss !== issuer ||
    p.role !== 'authenticated' ||
    !UUID.test(sub) ||
    !clientId ||
    !UUID.test(sessionId) ||
    exp <= nowSeconds
  ) {
    return { ok: false, reason: 'invalid' }
  }
  const scopes = typeof p.scope === 'string' ? p.scope.split(' ').filter(Boolean) : []
  return { ok: true, token, claims: { sub, clientId, sessionId, expiresAt: exp, scopes } }
}

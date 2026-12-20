/**
 * Point d'entrée HTTP du serveur MCP (Streamable HTTP, sans état), indépendant de Vercel :
 * prend une `Request` web standard et renvoie une `Response`. Testé tel quel.
 *
 * Pour chaque requête :
 * 1. Origine : une requête de navigateur venue d'un autre site est refusée.
 * 2. Jeton : forme, émetteur (Supabase), `client_id`, expiration. Sinon 401 + métadonnées
 *    (RFC 9728) pour que Claude lance la connexion.
 * 3. `mcp_begin()` avec le jeton : Supabase vérifie la signature, l'accès non révoqué et la
 *    limite de débit. Le client Supabase créé avec CE jeton sert aux outils : la RLS s'applique.
 * Le jeton n'est jamais transmis ailleurs qu'à Supabase, qui l'a émis.
 */
import { createMcpHandler } from '@modelcontextprotocol/server'
import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/database.js'
import { issuerOf, resourceMetadataUrlFor, resourceUrlFor, type McpConfig } from './config.js'
import { describe, TOOL_ERROR_MESSAGES } from './errors.js'
import type { Db } from './repo.js'
import { buildServer } from './server.js'
import { checkToken } from './token.js'

/** Origines de navigateur acceptées (les connecteurs Claude appellent depuis leurs serveurs). */
const ALLOWED_ORIGINS = new Set(['https://claude.ai', 'https://claude.com'])

const MAX_BODY_BYTES = 256 * 1024

const mcp = createMcpHandler(
  (ctx) => {
    const db = ctx.authInfo?.extra?.db as Db | undefined
    if (!db) throw new Error('missing auth context')
    return buildServer({ db })
  },
  { onerror: (error) => console.error('mcp: handler error', describe(error)) },
)

function json(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
  })
}

function unauthorized(config: McpConfig, request: Request, invalid: boolean): Response {
  const metadata = resourceMetadataUrlFor(config, request)
  const challenge = invalid
    ? `Bearer error="invalid_token", error_description="Connexion expirée ou révoquée", resource_metadata="${metadata}"`
    : `Bearer resource_metadata="${metadata}"`
  return json(
    401,
    {
      error: invalid ? 'invalid_token' : 'unauthorized',
      error_description: 'Connecte-toi à ton CRM Freelance pour utiliser ce connecteur.',
    },
    { 'WWW-Authenticate': challenge },
  )
}

/** Métadonnées de ressource protégée (RFC 9728). */
export function protectedResourceMetadata(config: McpConfig, request: Request): Response {
  return json(200, {
    resource: resourceUrlFor(config, request),
    authorization_servers: [issuerOf(config)],
    bearer_methods_supported: ['header'],
    scopes_supported: ['email'],
    resource_name: 'CRM Freelance',
  })
}

export type HandlerDeps = {
  /** Remplaçable en test. */
  createDb?: (token: string) => Db
}

export async function handleMcpRequest(
  request: Request,
  config: McpConfig,
  deps: HandlerDeps = {},
): Promise<Response> {
  const origin = request.headers.get('origin')
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return json(403, { error: 'forbidden_origin' })
  }
  if (request.method !== 'POST') {
    // Serveur sans état : pas de flux GET ni de session à fermer.
    return json(405, { error: 'method_not_allowed' }, { Allow: 'POST' })
  }
  const length = Number(request.headers.get('content-length') ?? '0')
  if (length > MAX_BODY_BYTES) return json(413, { error: 'payload_too_large' })

  const check = checkToken(request.headers.get('authorization'), issuerOf(config))
  if (!check.ok) return unauthorized(config, request, check.reason === 'invalid')

  const db =
    deps.createDb?.(check.token) ??
    createClient<Database>(config.supabaseUrl, config.supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${check.token}` } },
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    })

  const { data: status, error } = await db.rpc('mcp_begin', { p_limit: config.rateLimitPerMinute })
  if (error) {
    // Signature invalide ou jeton expiré : PostgREST refuse (401 / PGRST301…).
    const code = String((error as { code?: unknown }).code ?? '')
    if (code.startsWith('PGRST3') || code === '401') return unauthorized(config, request, true)
    console.error('mcp: begin failed', describe(error))
    return json(503, { error: 'unavailable', error_description: TOOL_ERROR_MESSAGES.unavailable })
  }
  if (status === 'revoked' || status === 'not_oauth') return unauthorized(config, request, true)
  if (status === 'rate_limited') {
    return json(
      429,
      { error: 'rate_limited', error_description: TOOL_ERROR_MESSAGES.rate_limited },
      { 'Retry-After': '60' },
    )
  }
  if (status !== 'ok') return json(503, { error: 'unavailable' })

  return mcp.fetch(request, {
    authInfo: {
      token: check.token,
      clientId: check.claims.clientId,
      scopes: check.claims.scopes,
      expiresAt: check.claims.expiresAt,
      extra: { db, userId: check.claims.sub },
    },
  })
}

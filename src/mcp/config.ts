/**
 * Réglages du serveur MCP (connecteur Claude), lus dans les variables d'environnement
 * de la fonction Vercel. Aucun secret : l'adresse Supabase et la clé publique « anon »
 * suffisent, car chaque requête passe avec le jeton de l'utilisateur (la RLS s'applique).
 *
 * Important : les imports relatifs de `src/mcp/` finissent par `.js` — la fonction Vercel
 * tourne en ESM, où Node refuse les imports sans extension.
 */

export type McpConfig = {
  supabaseUrl: string
  supabaseAnonKey: string
  /** Adresse publique du serveur MCP (ex. https://crm.example.com/api/mcp), ou null : déduite de la requête. */
  resourceUrl: string | null
  /** Appels par minute et par compte. */
  rateLimitPerMinute: number
}

type Env = Record<string, string | undefined>

export function readConfig(env: Env): McpConfig | null {
  const supabaseUrl = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').replace(/\/+$/, '')
  const supabaseAnonKey = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || ''
  if (!supabaseUrl || !supabaseAnonKey) return null
  const limit = Number(env.MCP_RATE_LIMIT_PER_MINUTE)
  return {
    supabaseUrl,
    supabaseAnonKey,
    resourceUrl: env.MCP_RESOURCE_URL ? env.MCP_RESOURCE_URL.replace(/\/+$/, '') : null,
    rateLimitPerMinute: Number.isInteger(limit) && limit > 0 ? Math.min(limit, 600) : 60,
  }
}

/** Émetteur attendu des jetons : le serveur d'autorisation OAuth 2.1 de Supabase. */
export function issuerOf(config: McpConfig): string {
  return `${config.supabaseUrl}/auth/v1`
}

export const MCP_PATH = '/api/mcp'
export const RESOURCE_METADATA_PATH = `/.well-known/oauth-protected-resource${MCP_PATH}`

/** Adresse publique du serveur MCP, sans barre finale (exigée par Claude). */
export function resourceUrlFor(config: McpConfig, request: Request): string {
  if (config.resourceUrl) return config.resourceUrl
  return `${publicOrigin(request)}${MCP_PATH}`
}

export function publicOrigin(request: Request): string {
  const url = new URL(request.url)
  const host = request.headers.get('x-forwarded-host') ?? url.host
  const proto = request.headers.get('x-forwarded-proto') ?? url.protocol.replace(':', '')
  return `${proto}://${host}`
}

export function resourceMetadataUrlFor(config: McpConfig, request: Request): string {
  const resource = new URL(resourceUrlFor(config, request))
  return `${resource.origin}/.well-known/oauth-protected-resource${resource.pathname}`
}

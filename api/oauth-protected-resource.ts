// Fonction Vercel : métadonnées de ressource protégée (RFC 9728) du serveur MCP.
// Servie à /.well-known/oauth-protected-resource/api/mcp (réécriture dans vercel.json).
import { readConfig } from '../src/mcp/config.js'
import { protectedResourceMetadata } from '../src/mcp/handler.js'

export function GET(request: Request): Response {
  const config = readConfig(process.env)
  if (!config) return Response.json({ error: 'not_configured' }, { status: 503 })
  return protectedResourceMetadata(config, request)
}

// Fonction Vercel : serveur MCP du CRM (connecteur Claude). Voir docs/MCP.md.
// Toute la logique est dans src/mcp/ (testée) ; ce fichier ne fait que la brancher.
import { readConfig } from '../src/mcp/config.js'
import { handleMcpRequest } from '../src/mcp/handler.js'

async function handle(request: Request): Promise<Response> {
  const config = readConfig(process.env)
  if (!config) {
    console.error('mcp: SUPABASE_URL / SUPABASE_ANON_KEY manquantes')
    return Response.json({ error: 'not_configured' }, { status: 503 })
  }
  try {
    return await handleMcpRequest(request, config)
  } catch (error) {
    console.error('mcp: unexpected error', error instanceof Error ? error.name : 'unknown')
    return Response.json({ error: 'unavailable' }, { status: 503 })
  }
}

export const GET = handle
export const POST = handle
export const DELETE = handle

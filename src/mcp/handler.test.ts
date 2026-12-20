import type { McpConfig } from './config.js'
import { handleMcpRequest, protectedResourceMetadata } from './handler.js'
import { fakeSupabase, type FakeOptions } from './testing/fakeSupabase.js'
import { fakeToken, twoAccounts, USER_A, USER_B } from './testing/fixtures.js'

const config: McpConfig = {
  supabaseUrl: 'https://project.supabase.co',
  supabaseAnonKey: 'anon',
  resourceUrl: 'https://crm.example.com/api/mcp',
  rateLimitPerMinute: 60,
}

const TODAY = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Africa/Tunis',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
}).format(new Date())

let world = twoAccounts(TODAY)
beforeEach(() => {
  world = twoAccounts(TODAY)
})

let rpcId = 0
function rpc(method: string, params: unknown, headers: Record<string, string> = {}) {
  return new Request('https://crm.example.com/api/mcp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      'MCP-Protocol-Version': '2025-06-18',
      ...headers,
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: ++rpcId, method, params }),
  })
}

/** Lit une réponse JSON-RPC (JSON ou flux SSE). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- réponses JSON-RPC libres
type Json = any
async function body(response: Response): Promise<{ result?: Json; error?: Json }> {
  const text = await response.text()
  const data = text.startsWith('{')
    ? text
    : (text
        .split('\n')
        .find((l) => l.startsWith('data:'))
        ?.slice(5) ?? '{}')
  return JSON.parse(data)
}

function call(
  tool: string,
  args: Record<string, unknown> = {},
  {
    user = USER_A,
    options = {},
    token = fakeToken({ sub: user }),
  }: { user?: string; options?: FakeOptions; token?: string } = {},
) {
  return handleMcpRequest(
    rpc('tools/call', { name: tool, arguments: args }, { Authorization: `Bearer ${token}` }),
    config,
    { createDb: () => fakeSupabase(world.tables, user, options) },
  )
}

async function toolJson(response: Response) {
  const { result } = await body(response)
  expect(result.isError).toBeFalsy()
  return JSON.parse(result.content[0].text)
}

describe('access control', () => {
  it('asks for a login with the resource metadata (401)', async () => {
    const res = await handleMcpRequest(rpc('tools/list', {}), config)
    expect(res.status).toBe(401)
    expect(res.headers.get('WWW-Authenticate')).toBe(
      'Bearer resource_metadata="https://crm.example.com/.well-known/oauth-protected-resource/api/mcp"',
    )
  })

  it.each([
    ['another issuer', { iss: 'https://evil.example/auth/v1' }],
    ['an expired token', { exp: 1000 }],
    ['a normal app session (no client_id)', { client_id: undefined }],
    ['the anon role', { role: 'anon' }],
  ])('rejects %s as invalid_token', async (_, claims) => {
    const res = await call('list_stages', {}, { token: fakeToken(claims) })
    expect(res.status).toBe(401)
    expect(res.headers.get('WWW-Authenticate')).toContain('error="invalid_token"')
  })

  it('rejects a revoked access', async () => {
    const res = await call('list_stages', {}, { options: { begin: 'revoked' } })
    expect(res.status).toBe(401)
  })

  it('rejects a bad signature reported by Supabase', async () => {
    const res = await call(
      'list_stages',
      {},
      {
        options: { begin: { code: 'PGRST301', message: 'JWSInvalidSignature' } },
      },
    )
    expect(res.status).toBe(401)
  })

  it('limits the call rate (429)', async () => {
    const res = await call('list_stages', {}, { options: { begin: 'rate_limited' } })
    expect(res.status).toBe(429)
    expect(res.headers.get('Retry-After')).toBe('60')
    expect((await res.json()).error_description).toMatch(/Trop de demandes|minute/)
  })

  it('refuses a browser call from another site (403)', async () => {
    const req = rpc('tools/list', {}, { Origin: 'https://evil.example' })
    expect((await handleMcpRequest(req, config)).status).toBe(403)
  })

  it('only accepts POST (405)', async () => {
    const req = new Request('https://crm.example.com/api/mcp', { method: 'GET' })
    const res = await handleMcpRequest(req, config)
    expect(res.status).toBe(405)
    expect(res.headers.get('Allow')).toBe('POST')
  })

  it('refuses a body that is too large (413)', async () => {
    const req = rpc('tools/list', {}, { 'Content-Length': String(1024 * 1024) })
    expect((await handleMcpRequest(req, config)).status).toBe(413)
  })

  it('publishes the protected resource metadata', async () => {
    const res = protectedResourceMetadata(config, new Request('https://crm.example.com/x'))
    expect(await res.json()).toMatchObject({
      resource: 'https://crm.example.com/api/mcp',
      authorization_servers: ['https://project.supabase.co/auth/v1'],
    })
  })
})

describe('tools', () => {
  it('lists the read-only tools', async () => {
    const res = await handleMcpRequest(
      rpc('tools/list', {}, { Authorization: `Bearer ${fakeToken()}` }),
      config,
      { createDb: () => fakeSupabase(world.tables, USER_A) },
    )
    const { result } = await body(res)
    const names = result.tools.map((t: { name: string }) => t.name).sort()
    expect(names).toEqual([
      'get_contact',
      'get_dashboard',
      'get_today_follow_ups',
      'list_pipeline',
      'list_stages',
      'search_contacts',
    ])
    for (const tool of result.tools) {
      expect(tool.annotations).toMatchObject({ readOnlyHint: true, destructiveHint: false })
    }
  })

  it('list_stages', async () => {
    const data = await toolJson(await call('list_stages'))
    expect(JSON.stringify(data)).toContain('Proposition envoyée')
  })

  it('search_contacts paginates and filters', async () => {
    const data = await toolJson(await call('search_contacts', { query: 'studio', limit: 1 }))
    expect(JSON.stringify(data)).toContain('Sarra Ben Ali')
    expect(JSON.stringify(data)).not.toContain('Karim')
  })

  it('search_contacts refuses more than 50 results', async () => {
    const { result } = await body(await call('search_contacts', { limit: 51 }))
    expect(result.isError).toBe(true)
  })

  it('get_contact', async () => {
    const data = await toolJson(await call('get_contact', { contact_id: world.sarra.id }))
    expect(JSON.stringify(data)).toContain('Studio Nour')
    expect(data.opportunities[0].amount.formatted).toMatch(/^2\s400\sDT$/)
  })

  it('get_contact explains an invalid id in French', async () => {
    const { result } = await body(await call('get_contact', { contact_id: 'nope' }))
    expect(result.isError).toBe(true)
    expect(result.content[0].text).toContain('Identifiant de contact invalide')
  })

  it('get_today_follow_ups', async () => {
    const data = await toolJson(await call('get_today_follow_ups'))
    expect(JSON.stringify(data)).toContain('Projet Sarra Ben Ali')
  })

  it('list_pipeline', async () => {
    const data = await toolJson(await call('list_pipeline'))
    expect(JSON.stringify(data)).toContain('Projet Sarra Ben Ali')
  })

  it('get_dashboard', async () => {
    const data = await toolJson(await call('get_dashboard'))
    expect(data).toBeTruthy()
  })

  it('hides technical errors behind a French message', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { result } = await body(
      await call('list_stages', {}, { options: { readError: { code: '500', message: 'boom' } } }),
    )
    expect(result.isError).toBe(true)
    expect(result.content[0].text).not.toContain('boom')
    spy.mockRestore()
  })
})

describe('isolation (simulated RLS)', () => {
  const tools: [string, () => Record<string, unknown>][] = [
    ['get_today_follow_ups', () => ({})],
    ['search_contacts', () => ({ limit: 50 })],
    ['list_pipeline', () => ({ include_all_closed: true })],
    ['get_dashboard', () => ({})],
    ['list_stages', () => ({})],
  ]

  it.each(tools)('%s never shows B’s data to A', async (tool, args) => {
    const res = await call(tool, args(), { user: USER_A })
    const text = JSON.stringify(await body(res))
    expect(text).not.toContain('secret')
    expect(text).not.toContain('SECRET-B')
    for (const s of world.stagesB) expect(text).not.toContain(s.id)
  })

  it('get_contact does not find B’s contact for A', async () => {
    const { result } = await body(await call('get_contact', { contact_id: world.secret.id }))
    expect(result.isError).toBe(true)
    expect(JSON.stringify(result)).not.toContain('SECRET-B')
  })

  it('B sees their own data', async () => {
    const text = JSON.stringify(await body(await call('search_contacts', {}, { user: USER_B })))
    expect(text).toContain('Contact secret de B')
    expect(text).not.toContain('Sarra')
  })
})

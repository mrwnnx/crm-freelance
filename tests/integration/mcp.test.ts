/**
 * Connecteur Claude contre un vrai Supabase local : connexion OAuth (enregistrement
 * dynamique + PKCE), isolation entre deux comptes, écritures refusées, révocation.
 */
import crypto from 'node:crypto'

import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { readConfig, type McpConfig } from '../../src/mcp/config.js'
import { handleMcpRequest } from '../../src/mcp/handler.js'
import type { Database } from '../../src/types/database.js'

/**
 * Uniquement avec SUPABASE_URL donné explicitement, et sur une base locale, sauf
 * MCP_INTEGRATION_ALLOW_REMOTE=1 (projet de test) : jamais de comptes de test en production.
 */
function integrationConfig(): McpConfig | null {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_ANON_KEY
  if (!url || !key) return null
  const local = ['127.0.0.1', 'localhost'].includes(new URL(url).hostname)
  if (!local && process.env.MCP_INTEGRATION_ALLOW_REMOTE !== '1') return null
  return readConfig({ SUPABASE_URL: url, SUPABASE_ANON_KEY: key })
}

const config = integrationConfig()
const CALLBACK = 'https://claude.ai/api/mcp/auth_callback'
const NIL = '00000000-0000-0000-0000-000000000000'

type Account = {
  email: string
  app: SupabaseClient<Database>
  clientId: string
  token: string
  contactId: string
}

const opts = { auth: { persistSession: false, autoRefreshToken: false } }

async function signUp(cfg: McpConfig, label: string) {
  const email = `${label}-${crypto.randomUUID()}@test.local`
  const app = createClient<Database>(cfg.supabaseUrl, cfg.supabaseAnonKey, opts)
  const { data, error } = await app.auth.signUp({ email, password: 'Passw0rd!long' })
  if (error || !data.session) throw new Error(`signUp: ${error?.message ?? 'no session'}`)
  return { email, app }
}

/** Parcours OAuth complet, comme Claude : enregistrement, autorisation, accord, jeton. */
async function connectClaude(cfg: McpConfig, app: SupabaseClient<Database>) {
  const auth = `${cfg.supabaseUrl}/auth/v1`
  const reg = await fetch(`${auth}/oauth/clients/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      client_name: 'Claude',
      redirect_uris: [CALLBACK],
      token_endpoint_auth_method: 'none',
    }),
  }).then((r) => r.json() as Promise<{ client_id: string }>)
  const verifier = crypto.randomBytes(32).toString('base64url')
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url')
  const authorize = await fetch(
    `${auth}/oauth/authorize?${new URLSearchParams({
      response_type: 'code',
      client_id: reg.client_id,
      redirect_uri: CALLBACK,
      code_challenge: challenge,
      code_challenge_method: 'S256',
      state: 'xyz',
    })}`,
    { redirect: 'manual' },
  )
  const consentUrl = new URL(authorize.headers.get('location') ?? '')
  expect(consentUrl.pathname).toBe('/autoriser-claude')
  const authorizationId = consentUrl.searchParams.get('authorization_id') ?? ''
  const details = await app.auth.oauth.getAuthorizationDetails(authorizationId)
  expect(details.error).toBeNull()
  const approved = await app.auth.oauth.approveAuthorization(authorizationId, {
    skipBrowserRedirect: true,
  })
  if (approved.error) throw approved.error
  const code = new URL(approved.data.redirect_url).searchParams.get('code') ?? ''
  const token = await fetch(`${auth}/oauth/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: CALLBACK,
      client_id: reg.client_id,
      code_verifier: verifier,
    }),
  }).then((r) => r.json() as Promise<{ access_token: string }>)
  return { clientId: reg.client_id, token: token.access_token }
}

async function setUpAccount(cfg: McpConfig, label: string, contactName: string) {
  const { email, app } = await signUp(cfg, label)
  const contact = await app
    .from('contacts')
    .insert({ name: contactName, notes: `NOTE-${label}` })
    .select('id')
    .single()
  if (contact.error) throw contact.error
  const stage = await app
    .from('stages')
    .select('id, default_probability')
    .eq('kind', 'open')
    .order('position')
    .limit(1)
  if (stage.error || !stage.data[0]) throw new Error('no stage')
  const today = new Date().toISOString().slice(0, 10)
  const opp = await app.from('opportunities').insert({
    contact_id: contact.data.id,
    stage_id: stage.data[0].id,
    title: `Projet ${label}`,
    amount_minor: 1_000_000,
    probability: stage.data[0].default_probability,
    next_action_date: today,
  })
  if (opp.error) throw opp.error
  const claude = await connectClaude(cfg, app)
  return { email, app, contactId: contact.data.id, ...claude } satisfies Account
}

let rpcId = 0
async function callTool(cfg: McpConfig, token: string, name: string, args = {}) {
  const res = await handleMcpRequest(
    new Request('https://crm.test/api/mcp', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        'MCP-Protocol-Version': '2025-06-18',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: ++rpcId,
        method: 'tools/call',
        params: { name, arguments: args },
      }),
    }),
    cfg,
  )
  const text = await res.text()
  return { status: res.status, text }
}

function oauthDb(cfg: McpConfig, token: string) {
  return createClient<Database>(cfg.supabaseUrl, cfg.supabaseAnonKey, {
    ...opts,
    global: { headers: { Authorization: `Bearer ${token}` } },
  })
}

describe.skipIf(!config)('Claude connector against Supabase', () => {
  const cfg = config as McpConfig
  let a: Account
  let b: Account

  beforeAll(async () => {
    a = await setUpAccount(cfg, 'a', 'Contact de A')
    b = await setUpAccount(cfg, 'b', 'Contact de B')
  })

  afterAll(async () => {
    await a?.app.auth.signOut()
    await b?.app.auth.signOut()
  })

  const reads: [string, (x: Account) => Record<string, unknown>][] = [
    ['get_today_follow_ups', () => ({})],
    ['search_contacts', () => ({ limit: 50 })],
    ['get_contact', (x) => ({ contact_id: x.contactId })],
    ['list_pipeline', () => ({ include_all_closed: true })],
    ['get_dashboard', () => ({})],
    ['list_stages', () => ({})],
  ]

  it.each(reads)('%s answers with the caller’s own data only', async (tool, args) => {
    for (const [me, other] of [
      [a, b],
      [b, a],
    ] as const) {
      const res = await callTool(cfg, me.token, tool, args(me))
      expect(res.status).toBe(200)
      expect(res.text).not.toContain('"isError":true')
      expect(res.text).not.toContain(other.contactId)
      expect(res.text).not.toContain(other === a ? 'Contact de A' : 'Contact de B')
      expect(res.text).not.toContain(other === a ? 'NOTE-a' : 'NOTE-b')
    }
  })

  it('does not open the other account’s contact', async () => {
    const res = await callTool(cfg, a.token, 'get_contact', { contact_id: b.contactId })
    expect(res.text).toContain('"isError":true')
    expect(res.text).not.toContain('NOTE-b')
  })

  it('refuses every write with a Claude token (phase 1)', async () => {
    const db = oauthDb(cfg, a.token)
    const insert = await db.from('contacts').insert({ name: 'via Claude' })
    expect(insert.error).not.toBeNull()
    const update = await db.from('contacts').update({ name: 'x' }).neq('id', NIL).select('id')
    expect(update.data ?? []).toHaveLength(0)
    const del = await db.from('contacts').delete().neq('id', NIL).select('id')
    expect(del.data ?? []).toHaveLength(0)
    const profile = await db.from('profiles').update({ first_name: 'x' }).neq('id', NIL).select()
    expect(profile.data ?? []).toHaveLength(0)
    // Les données sont intactes.
    const still = await a.app.from('contacts').select('id')
    expect(still.data).toHaveLength(1)
  })

  it('cannot change the email or the password with a Claude token', async () => {
    for (const body of [{ password: 'An0ther!long' }, { email: 'evil@test.local' }]) {
      const res = await fetch(`${cfg.supabaseUrl}/auth/v1/user`, {
        method: 'PUT',
        headers: {
          apikey: cfg.supabaseAnonKey,
          Authorization: `Bearer ${a.token}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify(body),
      })
      expect(res.status).toBe(403)
    }
  })

  it('rejects the app’s own session token (not a Claude token)', async () => {
    const { data } = await a.app.auth.getSession()
    const res = await callTool(cfg, data.session?.access_token ?? '', 'list_stages')
    expect(res.status).toBe(401)
  })

  it('stops working once access is revoked in Settings', async () => {
    expect((await callTool(cfg, a.token, 'list_stages')).status).toBe(200)
    const grants = await a.app.auth.oauth.listGrants()
    expect(grants.data?.map((g) => g.client.id)).toContain(a.clientId)
    const revoked = await a.app.auth.oauth.revokeGrant({ clientId: a.clientId })
    expect(revoked.error).toBeNull()
    for (const tool of reads.map(([t]) => t)) {
      expect((await callTool(cfg, a.token, tool, { contact_id: a.contactId })).status).toBe(401)
    }
    // Lecture directe de la base avec l'ancien jeton : plus rien.
    const direct = await oauthDb(cfg, a.token).from('contacts').select('id')
    expect(direct.data ?? []).toHaveLength(0)
    // B n'est pas touché, et A garde son appli.
    expect((await callTool(cfg, b.token, 'list_stages')).status).toBe(200)
    expect((await a.app.from('contacts').select('id')).data).toHaveLength(1)
  })

  it('limits the number of calls per minute and per account', async () => {
    const c = await setUpAccount(cfg, 'c', 'Contact de C')
    const strict = { ...cfg, rateLimitPerMinute: 3 }
    const statuses: number[] = []
    for (let i = 0; i < 4; i++)
      statuses.push((await callTool(strict, c.token, 'list_stages')).status)
    expect(statuses).toEqual([200, 200, 200, 429])
    // Les autres comptes ne sont pas freinés.
    expect((await callTool(cfg, b.token, 'list_stages')).status).toBe(200)
    await c.app.auth.signOut()
  })
})

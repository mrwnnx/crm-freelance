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

  it('refuses deletes and every change outside the four write tools', async () => {
    const db = oauthDb(cfg, a.token)
    const del = await db.from('contacts').delete().neq('id', NIL).select('id')
    expect(del.data ?? []).toHaveLength(0)
    const delOpp = await db.from('opportunities').delete().neq('id', NIL).select('id')
    expect(delOpp.data ?? []).toHaveLength(0)
    const update = await db.from('contacts').update({ name: 'x' }).neq('id', NIL).select('id')
    expect(update.data ?? []).toHaveLength(0)
    const profile = await db.from('profiles').update({ first_name: 'x' }).neq('id', NIL).select()
    expect(profile.data ?? []).toHaveLength(0)
    const stages = await db.from('stages').update({ name: 'x' }).neq('id', NIL).select()
    expect(stages.data ?? []).toHaveLength(0)
    const templates = await db
      .from('message_templates')
      .update({ name: 'x' })
      .neq('id', NIL)
      .select()
    expect(templates.data ?? []).toHaveLength(0)
    const newOpp = await db.from('opportunities').insert({
      contact_id: a.contactId,
      stage_id: NIL,
      title: 'x',
      amount_minor: 1,
      probability: 1,
    })
    expect(newOpp.error).not.toBeNull()
    // Une opportunité : seules l'étape et la relance peuvent changer.
    const amount = await db.from('opportunities').update({ amount_minor: 1 }).neq('id', NIL)
    expect(amount.error?.message).toContain('mcp_field_not_allowed')
    // Les données sont intactes.
    const still = await a.app.from('contacts').select('name')
    expect(still.data).toEqual([{ name: 'Contact de A' }])
    const opp = await a.app.from('opportunities').select('amount_minor').single()
    expect(opp.data?.amount_minor).toBe(1_000_000)
  })

  it('cannot attach a note to the other account’s contact', async () => {
    const res = await oauthDb(cfg, a.token)
      .from('activities')
      .insert({ contact_id: b.contactId, type: 'note', note: 'intrus' })
    expect(res.error?.message).toContain('mcp_contact_not_found')
    const bActivities = await b.app.from('activities').select('note')
    expect(JSON.stringify(bActivities.data)).not.toContain('intrus')
  })

  it('cannot write to the other account through the write tools', async () => {
    const bOpp = await b.app.from('opportunities').select('id, stage_id, next_action_date').single()
    const aOpp = await a.app.from('opportunities').select('id').single()
    const aWon = await a.app.from('stages').select('id').eq('kind', 'won').single()
    const bWon = await b.app.from('stages').select('id').eq('kind', 'won').single()
    if (!bOpp.data || !aOpp.data || !aWon.data || !bWon.data) throw new Error('setup')

    const attempts: [string, Record<string, unknown>][] = [
      ['move_opportunity', { opportunity_id: bOpp.data.id, stage_id: aWon.data.id }],
      ['move_opportunity', { opportunity_id: bOpp.data.id, stage_id: bWon.data.id }],
      ['move_opportunity', { opportunity_id: aOpp.data.id, stage_id: bWon.data.id }],
      ['log_activity', { contact_id: b.contactId, type: 'call', outcome: 'interested' }],
      [
        'log_activity',
        {
          contact_id: a.contactId,
          opportunity_id: bOpp.data.id,
          type: 'call',
          next_follow_up: 'default',
        },
      ],
    ]
    for (const [tool, args] of attempts) {
      const res = await callTool(cfg, a.token, tool, args)
      expect(res.text, `${tool} ${JSON.stringify(args)}`).toContain('"isError":true')
    }

    // Rien n'a bougé chez B, ni chez A.
    const bAfter = await b.app.from('opportunities').select('stage_id, next_action_date').single()
    expect(bAfter.data).toEqual({
      stage_id: bOpp.data.stage_id,
      next_action_date: bOpp.data.next_action_date,
    })
    const bActivities = await b.app.from('activities').select('id')
    expect(bActivities.data ?? []).toHaveLength(0)
    const aActivities = await a.app.from('activities').select('id')
    expect(aActivities.data ?? []).toHaveLength(0)
    const aAfter = await a.app.from('opportunities').select('stage_id').single()
    expect(aAfter.data?.stage_id).not.toBe(bWon.data.id)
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

  it('adds contacts, logs an exchange and moves an opportunity, with an audit trail', async () => {
    const added = await callTool(cfg, a.token, 'add_contact', { name: 'Prospect Claude' })
    expect(added.text).toContain('\\"created\\":true')
    const again = await callTool(cfg, a.token, 'add_contact', { name: 'prospect  claude' })
    expect(again.text).toContain('\\"duplicate\\":true')
    const bulk = await callTool(cfg, a.token, 'add_contacts_bulk', {
      contacts: [{ name: 'Lot 1' }, { name: 'Lot 2' }, { name: 'Contact de A' }, { name: '' }],
    })
    expect(bulk.text).toContain('\\"created\\":2')
    expect(bulk.text).toContain('\\"skipped_duplicates\\":1')
    expect(bulk.text).toContain('\\"errors\\":1')

    const opp = await a.app.from('opportunities').select('id').single()
    const stages = await a.app.from('stages').select('id, kind').order('position')
    const lost = stages.data?.find((x) => x.kind === 'lost')
    const won = stages.data?.find((x) => x.kind === 'won')
    const noReason = await callTool(cfg, a.token, 'move_opportunity', {
      opportunity_id: opp.data?.id,
      stage_id: lost?.id,
    })
    expect(noReason.text).toContain('"isError":true')

    const logged = await callTool(cfg, a.token, 'log_activity', {
      contact_id: a.contactId,
      opportunity_id: opp.data?.id,
      type: 'call',
      outcome: 'interested',
      next_follow_up: 'default',
    })
    expect(logged.text).not.toContain('"isError":true')

    const moved = await callTool(cfg, a.token, 'move_opportunity', {
      opportunity_id: opp.data?.id,
      stage_id: won?.id,
    })
    expect(moved.text).toContain('client')
    const after = await a.app.from('opportunities').select('stage_id, won_at').single()
    expect(after.data?.stage_id).toBe(won?.id)
    const history = await a.app.from('activities').select('type').eq('contact_id', a.contactId)
    expect(history.data?.map((x) => x.type).sort()).toEqual(['call', 'stage_change'])

    // Journal : visible par A seulement, sans nom ni contenu.
    const audit = await a.app.from('mcp_audit_log').select('*')
    expect(audit.data?.length).toBeGreaterThanOrEqual(6)
    expect(JSON.stringify(audit.data)).not.toContain('Prospect Claude')
    expect(audit.data?.map((x) => x.tool)).toContain('move_opportunity:update')
    expect((await b.app.from('mcp_audit_log').select('id')).data).toHaveLength(0)
    // Personne ne peut écrire dans le journal.
    const forged = await a.app
      .from('mcp_audit_log')
      .insert({ client_id: 'x', tool: 'x', object_type: 'contact' } as never)
    expect(forged.error).not.toBeNull()
  })

  it('caps Claude at 300 writes per day and per account', async () => {
    const d = await setUpAccount(cfg, 'd', 'Contact de D')
    const db = oauthDb(cfg, d.token)
    const rows = (n: number, p: string) =>
      Array.from({ length: n }, (_, i) => ({ name: `${p}${i}` }))
    expect(await db.from('contacts').insert(rows(300, 'ok'))).toMatchObject({ error: null })
    const over = await db.from('contacts').insert({ name: 'trop' })
    expect(over.error?.message).toContain('mcp_daily_limit')
    // L'app du CRM n'est pas limitée.
    expect((await d.app.from('contacts').insert({ name: 'via app' })).error).toBeNull()
    await d.app.auth.signOut()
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
    // Plus aucune écriture non plus.
    const write = await oauthDb(cfg, a.token).from('contacts').insert({ name: 'après révocation' })
    expect(write.error).not.toBeNull()
    // B n'est pas touché, et A garde son appli.
    expect((await callTool(cfg, b.token, 'list_stages')).status).toBe(200)
    expect((await a.app.from('contacts').select('id')).data?.length).toBeGreaterThan(0)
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

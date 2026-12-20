import { readConfig, resourceMetadataUrlFor, resourceUrlFor } from './config.js'
import { inTimeZone, isTimeZone, todayIn } from './dates.js'
import { fakeToken, ISSUER, USER_A } from './testing/fixtures.js'
import { checkToken, readBearer } from './token.js'

describe('readBearer', () => {
  it('reads a Bearer header', () => {
    expect(readBearer('Bearer abc.def.ghi')).toBe('abc.def.ghi')
    expect(readBearer('bearer abc')).toBe('abc')
    expect(readBearer('Basic abc')).toBeNull()
    expect(readBearer(null)).toBeNull()
    expect(readBearer('Bearer a b')).toBeNull()
  })
})

describe('checkToken', () => {
  const now = Math.floor(Date.now() / 1000)
  it('accepts an OAuth token from Supabase', () => {
    const check = checkToken(`Bearer ${fakeToken()}`, ISSUER, now)
    expect(check).toMatchObject({ ok: true, claims: { sub: USER_A, scopes: ['email'] } })
  })
  it('reports a missing token', () => {
    expect(checkToken(null, ISSUER, now)).toEqual({ ok: false, reason: 'missing' })
  })
  it.each([
    ['garbage', 'Bearer abc'],
    ['bad base64', 'Bearer a.%%%.c'],
    ['another issuer', `Bearer ${fakeToken({ iss: 'https://x/auth/v1' })}`],
    ['expired', `Bearer ${fakeToken({ exp: now - 1 })}`],
    ['no session', `Bearer ${fakeToken({ session_id: undefined })}`],
    ['bad sub', `Bearer ${fakeToken({ sub: 'admin' })}`],
    ['service role', `Bearer ${fakeToken({ role: 'service_role' })}`],
  ])('rejects %s', (_, header) => {
    expect(checkToken(header, ISSUER, now)).toEqual({ ok: false, reason: 'invalid' })
  })
})

describe('readConfig', () => {
  it('needs the Supabase address and public key', () => {
    expect(readConfig({})).toBeNull()
    expect(
      readConfig({ VITE_SUPABASE_URL: 'https://p.supabase.co/', VITE_SUPABASE_ANON_KEY: 'k' }),
    ).toEqual({
      supabaseUrl: 'https://p.supabase.co',
      supabaseAnonKey: 'k',
      resourceUrl: null,
      rateLimitPerMinute: 60,
    })
  })
  it('caps the rate limit', () => {
    const c = readConfig({
      SUPABASE_URL: 'u',
      SUPABASE_ANON_KEY: 'k',
      MCP_RATE_LIMIT_PER_MINUTE: '5000',
    })
    expect(c?.rateLimitPerMinute).toBe(600)
  })
  it('derives the public addresses from the request', () => {
    const c = readConfig({ SUPABASE_URL: 'u', SUPABASE_ANON_KEY: 'k' })!
    const req = new Request('http://internal/api/mcp', {
      headers: { 'x-forwarded-host': 'crm.example.com', 'x-forwarded-proto': 'https' },
    })
    expect(resourceUrlFor(c, req)).toBe('https://crm.example.com/api/mcp')
    expect(resourceMetadataUrlFor(c, req)).toBe(
      'https://crm.example.com/.well-known/oauth-protected-resource/api/mcp',
    )
  })
})

describe('dates', () => {
  it('computes today in a time zone', () => {
    const at = new Date('2026-12-20T23:30:00Z')
    expect(todayIn('Africa/Tunis', at)).toBe('2026-12-21')
    expect(todayIn('America/New_York', at)).toBe('2026-12-20')
    expect(isTimeZone('Africa/Tunis')).toBe(true)
    expect(isTimeZone('Mars/Olympus')).toBe(false)
  })
  it('runs a computation in a time zone and restores it', () => {
    const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process
      ?.env
    const before = env?.TZ
    const hour = inTimeZone('Asia/Tokyo', () => new Date('2026-12-20T00:00:00Z').getHours())
    expect(hour).toBe(9)
    expect(env?.TZ).toBe(before)
  })
})

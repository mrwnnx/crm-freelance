import type { Activity, Contact, Opportunity, Profile, Stage } from '../../types/database.js'
import type { Tables } from './fakeSupabase.js'

export const USER_A = '00000000-0000-4000-8000-00000000000a'
export const USER_B = '00000000-0000-4000-8000-00000000000b'
export const ISSUER = 'https://project.supabase.co/auth/v1'

const NOW = '2026-12-01T09:00:00.000Z'

let seq = 0
const id = () => `10000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`

function profile(userId: string, firstName: string): Profile {
  return {
    id: userId,
    first_name: firstName,
    default_currency: 'TND',
    default_country_code: '216',
    follow_up_default_days: 3,
    monthly_goal_minor: 5_000_000,
    monthly_charges_minor: null,
    working_days_per_month: 20,
    language: 'fr',
    created_at: NOW,
    updated_at: NOW,
  }
}

function stages(userId: string): Stage[] {
  const rows: [string, Stage['kind'], number][] = [
    ['Nouveau', 'open', 10],
    ['Proposition envoyée', 'open', 50],
    ['Gagné', 'won', 100],
    ['Perdu', 'lost', 0],
  ]
  return rows.map(([name, kind, p], position) => ({
    id: id(),
    user_id: userId,
    name,
    position,
    kind,
    default_probability: p,
    created_at: NOW,
  }))
}

export function contact(userId: string, name: string, extra: Partial<Contact> = {}): Contact {
  return {
    id: id(),
    user_id: userId,
    name,
    company: null,
    phone: null,
    email: null,
    source: 'autre',
    notes: null,
    created_at: NOW,
    updated_at: NOW,
    ...extra,
  }
}

export function opportunity(
  userId: string,
  c: Contact,
  stage: Stage,
  extra: Partial<Opportunity> = {},
): Opportunity {
  return {
    id: id(),
    user_id: userId,
    contact_id: c.id,
    stage_id: stage.id,
    title: `Projet ${c.name}`,
    amount_minor: 2_400_000,
    currency: 'TND',
    probability: stage.default_probability,
    probability_overridden: false,
    expected_close_date: null,
    next_action_date: null,
    next_action_note: null,
    won_at: null,
    lost_at: null,
    lost_reason: null,
    created_at: NOW,
    updated_at: NOW,
    ...extra,
  }
}

export function activity(userId: string, c: Contact, extra: Partial<Activity> = {}): Activity {
  return {
    id: id(),
    user_id: userId,
    contact_id: c.id,
    opportunity_id: null,
    type: 'call',
    outcome: 'interested',
    note: null,
    occurred_at: NOW,
    auto: false,
    created_at: NOW,
    ...extra,
  }
}

function stageAt(list: Stage[], index: number): Stage {
  const s = list[index]
  if (!s) throw new Error('stage')
  return s
}

/** Deux comptes, A et B, chacun avec ses données (B a un « secret » que A ne doit jamais voir). */
export function twoAccounts(today: string) {
  const stagesA = stages(USER_A)
  const stagesB = stages(USER_B)
  const sarra = contact(USER_A, 'Sarra Ben Ali', { company: 'Studio Nour', email: 'sarra@a.tn' })
  const karim = contact(USER_A, 'Karim Trabelsi')
  const secret = contact(USER_B, 'Contact secret de B', { notes: 'SECRET-B' })
  const oppA = opportunity(USER_A, sarra, stageAt(stagesA, 1), { next_action_date: today })
  const oppB = opportunity(USER_B, secret, stageAt(stagesB, 1), {
    title: 'Projet secret de B',
    next_action_date: today,
  })
  const tables: Tables = {
    profiles: [profile(USER_A, 'Amel'), profile(USER_B, 'Bilel')],
    stages: [...stagesA, ...stagesB],
    contacts: [sarra, karim, secret],
    opportunities: [oppA, oppB],
    activities: [activity(USER_A, sarra), activity(USER_B, secret, { note: 'SECRET-B' })],
  }
  return { tables, stagesA, stagesB, sarra, karim, secret, oppA, oppB }
}

export function base64url(value: string): string {
  return btoa(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Jeton de forme valide (la signature n'est pas vérifiée ici : Supabase s'en charge). */
export function fakeToken(claims: Record<string, unknown> = {}): string {
  const payload = {
    iss: ISSUER,
    sub: USER_A,
    role: 'authenticated',
    aud: 'authenticated',
    client_id: '20000000-0000-4000-8000-000000000001',
    session_id: '30000000-0000-4000-8000-000000000001',
    scope: 'email',
    exp: Math.floor(Date.now() / 1000) + 3600,
    ...claims,
  }
  return [
    base64url(JSON.stringify({ alg: 'ES256', typ: 'JWT' })),
    base64url(JSON.stringify(payload)),
    'signature',
  ].join('.')
}

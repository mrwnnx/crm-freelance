/**
 * Faux backend en mémoire qui remplace `src/data/*` dans les tests
 * (branché dans src/test/setup.ts). Reproduit les règles de la migration :
 * suppression en cascade, changement d'étape via move_opportunity_to_stage.
 */
import type { Session } from '@supabase/supabase-js'
import { vi } from 'vitest'

import type * as ActivitiesApi from '@/data/activities'
import type * as AuthApi from '@/data/auth'
import type * as ContactsApi from '@/data/contacts'
import type * as OpportunitiesApi from '@/data/opportunities'
import type * as ProfileApi from '@/data/profile'
import type * as StagesApi from '@/data/stages'
import { applyStageMove } from '@/domain/probability'
import type { Activity, Contact, Opportunity, Profile, Stage } from '@/types/database'

import { fakeSession, TEST_USER_ID } from './session'

type Db = {
  session: Session | null
  profile: Profile
  stages: Stage[]
  contacts: Contact[]
  opportunities: Opportunity[]
  activities: Activity[]
}

const NOW = '2026-12-16T09:00:00.000Z'
let seq = 0
const uuid = () => `00000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`
const clone = <T>(v: T): T => structuredClone(v)

function defaultStages(): Stage[] {
  const rows: [string, Stage['kind'], number][] = [
    ['Prospect', 'open', 10],
    ['Premier échange', 'open', 25],
    ['Devis envoyé', 'open', 50],
    ['Négociation', 'open', 75],
    ['Gagné', 'won', 100],
    ['Perdu', 'lost', 0],
  ]
  return rows.map(([name, kind, p], position) => ({
    id: `stage-${position}`,
    user_id: TEST_USER_ID,
    name,
    position,
    kind,
    default_probability: p,
    created_at: NOW,
  }))
}

export const db: Db = {} as Db

export function resetDb() {
  seq = 0
  Object.assign(db, {
    session: fakeSession(),
    profile: {
      id: TEST_USER_ID,
      first_name: 'Sarra',
      default_currency: 'TND',
      default_country_code: '216',
      follow_up_default_days: 3,
      created_at: NOW,
      updated_at: NOW,
    },
    stages: defaultStages(),
    contacts: [],
    opportunities: [],
    activities: [],
  } satisfies Db)
}

export function stage(name: string): Stage {
  const s = db.stages.find((x) => x.name === name)
  if (!s) throw new Error(`stage ${name}`)
  return s
}

export function seedContact(patch: Partial<Contact> & { name: string }): Contact {
  const row: Contact = {
    id: uuid(),
    user_id: TEST_USER_ID,
    company: null,
    phone: null,
    email: null,
    source: 'autre',
    notes: null,
    created_at: NOW,
    updated_at: NOW,
    ...patch,
  }
  db.contacts.push(row)
  return row
}

export function seedOpportunity(
  patch: Partial<Opportunity> & { title: string; contact_id: string; stage_id?: string },
): Opportunity {
  const st = db.stages.find((s) => s.id === patch.stage_id) ?? db.stages[0]!
  const row: Opportunity = {
    id: uuid(),
    user_id: TEST_USER_ID,
    stage_id: st.id,
    amount_minor: 0,
    currency: 'TND',
    probability: st.default_probability,
    probability_overridden: false,
    expected_close_date: null,
    next_action_date: null,
    next_action_note: null,
    won_at: st.kind === 'won' ? NOW : null,
    lost_at: st.kind === 'lost' ? NOW : null,
    created_at: NOW,
    updated_at: NOW,
    ...patch,
  }
  db.opportunities.push(row)
  return row
}

export function seedActivity(patch: Partial<Activity> & { contact_id: string }): Activity {
  const row: Activity = {
    id: uuid(),
    user_id: TEST_USER_ID,
    opportunity_id: null,
    type: 'note',
    outcome: null,
    note: null,
    occurred_at: NOW,
    auto: false,
    created_at: NOW,
    ...patch,
  }
  db.activities.push(row)
  return row
}

const contactRef = (id: string) => {
  const c = db.contacts.find((x) => x.id === id)!
  return { id: c.id, name: c.name, company: c.company, phone: c.phone, email: c.email }
}
const withContact = (o: Opportunity) => ({ ...clone(o), contact: contactRef(o.contact_id) })
const byOccurredDesc = (a: Activity, b: Activity) => b.occurred_at.localeCompare(a.occurred_at)

export const fakeAuth = {
  getSession: vi.fn(async () => db.session),
  onAuthStateChange: vi.fn(() => () => {}),
  signIn: vi.fn(async () => {}),
  signUp: vi.fn(async () => ({ needsConfirmation: true })),
  resendSignupEmail: vi.fn(async () => {}),
  sendPasswordReset: vi.fn(async () => {}),
  updatePassword: vi.fn(async () => {}),
  signOut: vi.fn(async () => {}),
} satisfies typeof AuthApi

export const fakeProfile = {
  getProfile: vi.fn(async () => clone(db.profile)),
  updateProfile: vi.fn(async (_id: string, patch: ProfileApi.ProfilePatch) => {
    Object.assign(db.profile, patch)
    return clone(db.profile)
  }),
} satisfies typeof ProfileApi

export const fakeStages = {
  listStages: vi.fn(async () => clone([...db.stages].sort((a, b) => a.position - b.position))),
} satisfies typeof StagesApi

export const fakeContacts = {
  listContacts: vi.fn(async () =>
    [...db.contacts]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((c) => ({
        ...clone(c),
        opportunities: db.opportunities
          .filter((o) => o.contact_id === c.id)
          .map((o) => ({
            id: o.id,
            stage_id: o.stage_id,
            next_action_date: o.next_action_date,
            stage: { kind: db.stages.find((s) => s.id === o.stage_id)!.kind },
          })),
        activities: db.activities
          .filter((a) => a.contact_id === c.id)
          .sort(byOccurredDesc)
          .slice(0, 1)
          .map((a) => ({ occurred_at: a.occurred_at })),
      })),
  ),
  getContact: vi.fn(async (id: string) => clone(db.contacts.find((c) => c.id === id) ?? null)),
  createContact: vi.fn(async (input: ContactsApi.ContactInput) =>
    clone(seedContact({ ...input, source: input.source ?? 'autre' })),
  ),
  updateContact: vi.fn(async (id: string, patch: Partial<Contact>) => {
    const c = db.contacts.find((x) => x.id === id)!
    Object.assign(c, patch)
    return clone(c)
  }),
  deleteContact: vi.fn(async (id: string) => {
    db.contacts = db.contacts.filter((c) => c.id !== id)
    db.opportunities = db.opportunities.filter((o) => o.contact_id !== id)
    db.activities = db.activities.filter((a) => a.contact_id !== id)
  }),
  countContactDependencies: vi.fn(async (id: string) => ({
    opportunities: db.opportunities.filter((o) => o.contact_id === id).length,
    activities: db.activities.filter((a) => a.contact_id === id).length,
  })),
} satisfies typeof ContactsApi

export const fakeOpportunities = {
  listOpportunities: vi.fn(async () =>
    [...db.opportunities].sort((a, b) => b.created_at.localeCompare(a.created_at)).map(withContact),
  ),
  getOpportunity: vi.fn(async (id: string) => {
    const o = db.opportunities.find((x) => x.id === id)
    return o ? withContact(o) : null
  }),
  listOpportunitiesForContact: vi.fn(async (contactId: string) =>
    clone(db.opportunities.filter((o) => o.contact_id === contactId)),
  ),
  createOpportunity: vi.fn(async (input: OpportunitiesApi.OpportunityInput) =>
    clone(seedOpportunity({ ...input, created_at: new Date().toISOString() })),
  ),
  updateOpportunity: vi.fn(async (id: string, patch: OpportunitiesApi.OpportunityPatch) => {
    const o = db.opportunities.find((x) => x.id === id)!
    Object.assign(o, patch)
    return clone(o)
  }),
  deleteOpportunity: vi.fn(async (id: string) => {
    db.opportunities = db.opportunities.filter((o) => o.id !== id)
    db.activities = db.activities.map((a) =>
      a.opportunity_id === id ? { ...a, opportunity_id: null } : a,
    )
  }),
  moveOpportunityToStage: vi.fn(async (opportunityId: string, stageId: string) => {
    const o = db.opportunities.find((x) => x.id === opportunityId)!
    const from = db.stages.find((s) => s.id === o.stage_id)!
    const to = db.stages.find((s) => s.id === stageId)!
    if (from.id === to.id) return clone(o)
    Object.assign(o, applyStageMove(o, from, to), {
      stage_id: to.id,
      won_at: to.kind === 'won' ? new Date().toISOString() : null,
      lost_at: to.kind === 'lost' ? new Date().toISOString() : null,
    })
    seedActivity({
      contact_id: o.contact_id,
      opportunity_id: o.id,
      type: 'stage_change',
      note: `${from.name} → ${to.name}`,
      auto: true,
      occurred_at: new Date().toISOString(),
    })
    return clone(o)
  }),
} satisfies typeof OpportunitiesApi

export const fakeActivities = {
  listActivities: vi.fn(async (filter: { contactId?: string; opportunityId?: string }) =>
    clone(
      db.activities
        .filter(
          (a) =>
            (!filter.contactId || a.contact_id === filter.contactId) &&
            (!filter.opportunityId || a.opportunity_id === filter.opportunityId),
        )
        .sort(byOccurredDesc),
    ),
  ),
  createActivity: vi.fn(async (input: ActivitiesApi.ActivityInput) =>
    clone(seedActivity({ ...input, occurred_at: input.occurred_at ?? new Date().toISOString() })),
  ),
} satisfies typeof ActivitiesApi

resetDb()

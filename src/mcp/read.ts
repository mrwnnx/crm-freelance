/**
 * Outils de lecture du serveur MCP : calculs purs sur les données déjà chargées
 * (avec le jeton de l'utilisateur). Même logique que les écrans du CRM, via `src/domain/`.
 * Les montants sont donnés en unités mineures (`amount_minor`) ET formatés (« 2 400 DT »).
 */
import { contactStatus } from '../domain/contactStatus.js'
import { matchesContactSearch } from '../domain/contacts.js'
import {
  averageDeal,
  dashboardStats,
  periodRange,
  wonInRange,
  type DashboardPeriod,
} from '../domain/dashboard.js'
import { daysOverdue } from '../domain/followUp.js'
import { goalProgress } from '../domain/goals.js'
import { formatMoney } from '../domain/money.js'
import { buildColumns } from '../domain/pipeline.js'
import { groupFollowUps, pipelineSummary } from '../domain/today.js'
import { fr } from '../i18n/fr.js'
import type { Activity, Contact, Opportunity, Profile, Stage } from '../types/database.js'

const LOCALE = 'fr-TN'

export type Money = { amount_minor: number; currency: string; formatted: string }

export function money(minor: number, currency: string): Money {
  return { amount_minor: minor, currency, formatted: formatMoney(minor, currency, LOCALE) }
}

const STAGE_KIND_LABELS = { open: 'en cours', won: 'gagnée', lost: 'perdue' } as const

function stageOut(stage: Stage) {
  return {
    id: stage.id,
    name: stage.name,
    kind: stage.kind,
    kind_label: STAGE_KIND_LABELS[stage.kind],
    position: stage.position,
    default_probability: stage.default_probability,
  }
}

function contactRef(contact: Contact | undefined) {
  return contact ? { id: contact.id, name: contact.name, company: contact.company } : null
}

export function opportunityOut(o: Opportunity, stage: Stage | undefined, today: string) {
  return {
    id: o.id,
    title: o.title,
    contact_id: o.contact_id,
    stage: stage ? { id: stage.id, name: stage.name, kind: stage.kind } : null,
    amount: money(o.amount_minor, o.currency),
    probability: o.probability,
    expected_close_date: o.expected_close_date,
    next_follow_up: o.next_action_date
      ? {
          date: o.next_action_date,
          note: o.next_action_note,
          days_overdue: daysOverdue(o.next_action_date, today),
        }
      : null,
    lost_reason: o.lost_reason ? fr.lostReasons[o.lost_reason] : null,
    won_at: o.won_at,
    lost_at: o.lost_at,
  }
}

// ---------------------------------------------------------------------------
// get_today_follow_ups
// ---------------------------------------------------------------------------

export function todayFollowUps(input: {
  opportunities: Opportunity[]
  contacts: Contact[]
  stages: Stage[]
  today: string
  timeZone: string
}) {
  const { opportunities, contacts, stages, today, timeZone } = input
  const contactById = new Map(contacts.map((c) => [c.id, c]))
  const stageById = new Map(stages.map((s) => [s.id, s]))
  const groups = groupFollowUps(opportunities, stages, today)
  const row = (o: Opportunity) => {
    const stage = stageById.get(o.stage_id)
    const contact = contactById.get(o.contact_id)
    return {
      opportunity_id: o.id,
      title: o.title,
      contact: contact
        ? {
            id: contact.id,
            name: contact.name,
            company: contact.company,
            phone: contact.phone,
            email: contact.email,
          }
        : null,
      stage: stage?.name ?? null,
      lost_to_recontact: stage?.kind === 'lost',
      follow_up_date: o.next_action_date,
      follow_up_note: o.next_action_note,
      days_overdue: daysOverdue(String(o.next_action_date), today),
      amount: money(o.amount_minor, o.currency),
    }
  }
  return {
    today,
    time_zone: timeZone,
    counts: {
      overdue: groups.overdue.length,
      today: groups.today.length,
      this_week: groups.upcoming.length,
    },
    overdue: groups.overdue.map(row),
    today_items: groups.today.map(row),
    this_week: groups.upcoming.map(row),
  }
}

// ---------------------------------------------------------------------------
// search_contacts
// ---------------------------------------------------------------------------

export type ContactFilter = 'all' | 'clients' | 'prospects'

export function searchContacts(input: {
  contacts: Contact[]
  opportunities: Opportunity[]
  stages: Stage[]
  query: string
  filter: ContactFilter
  limit: number
  offset: number
}) {
  const kind = new Map(input.stages.map((s) => [s.id, s.kind]))
  const oppsByContact = new Map<string, Opportunity[]>()
  for (const o of input.opportunities) {
    const list = oppsByContact.get(o.contact_id) ?? []
    list.push(o)
    oppsByContact.set(o.contact_id, list)
  }
  const rows = input.contacts
    .filter((c) => matchesContactSearch(c, input.query))
    .map((c) => {
      const opps = oppsByContact.get(c.id) ?? []
      const status = contactStatus(opps.map((o) => kind.get(o.stage_id) ?? 'open'))
      return {
        contact: c,
        status,
        open: opps.filter((o) => kind.get(o.stage_id) === 'open').length,
      }
    })
    .filter(
      (r) =>
        input.filter === 'all' ||
        (input.filter === 'clients' ? r.status === 'client' : r.status === 'prospect'),
    )
  const page = rows.slice(input.offset, input.offset + input.limit)
  const nextOffset = input.offset + page.length
  return {
    total: rows.length,
    offset: input.offset,
    next_offset: nextOffset < rows.length ? nextOffset : null,
    contacts: page.map(({ contact: c, status, open }) => ({
      id: c.id,
      name: c.name,
      company: c.company,
      email: c.email,
      phone: c.phone,
      source: fr.sources[c.source],
      status: fr.status[status],
      open_opportunities: open,
      created_at: c.created_at,
    })),
  }
}

// ---------------------------------------------------------------------------
// get_contact
// ---------------------------------------------------------------------------

export function contactDetail(input: {
  contact: Contact
  opportunities: Opportunity[]
  activities: Activity[]
  stages: Stage[]
  today: string
}) {
  const { contact: c, opportunities, activities, stages, today } = input
  const stageById = new Map(stages.map((s) => [s.id, s]))
  const status = contactStatus(opportunities.map((o) => stageById.get(o.stage_id)?.kind ?? 'open'))
  const titleById = new Map(opportunities.map((o) => [o.id, o.title]))
  return {
    id: c.id,
    name: c.name,
    company: c.company,
    email: c.email,
    phone: c.phone,
    source: fr.sources[c.source],
    status: fr.status[status],
    notes: c.notes,
    created_at: c.created_at,
    opportunities: opportunities.map((o) => opportunityOut(o, stageById.get(o.stage_id), today)),
    history: activities.map((a) => ({
      id: a.id,
      type: fr.activities.types[a.type],
      outcome: a.outcome ? fr.activities.outcomes[a.outcome] : null,
      note: a.note,
      occurred_at: a.occurred_at,
      opportunity: a.opportunity_id
        ? { id: a.opportunity_id, title: titleById.get(a.opportunity_id) ?? null }
        : null,
      automatic: a.auto,
    })),
  }
}

// ---------------------------------------------------------------------------
// list_pipeline / list_stages
// ---------------------------------------------------------------------------

export function pipeline(input: {
  stages: Stage[]
  opportunities: Opportunity[]
  contacts: Contact[]
  currency: string
  query: string
  includeAllClosed: boolean
  stageId: string | null
  today: string
}) {
  const contactById = new Map(input.contacts.map((c) => [c.id, c]))
  const items = input.opportunities.map((o) => ({
    ...o,
    contact: contactById.get(o.contact_id) ?? null,
  }))
  const columns = buildColumns(input.stages, items, {
    currency: input.currency,
    query: input.query,
    showAllClosed: input.includeAllClosed,
  }).filter((col) => !input.stageId || col.stage.id === input.stageId)
  const summary = pipelineSummary(input.stages, input.opportunities, input.currency)
  const otherCurrencies = input.opportunities.filter((o) => o.currency !== input.currency).length
  return {
    currency: input.currency,
    closed_filter: input.includeAllClosed ? 'tout' : '30 derniers jours',
    weighted_pipeline: money(summary.weighted, input.currency),
    other_currencies_not_counted: otherCurrencies,
    stages: columns.map((col) => ({
      ...stageOut(col.stage),
      count: col.items.length,
      total: money(col.total, input.currency),
      opportunities: col.items.map((o) => ({
        id: o.id,
        title: o.title,
        contact: contactRef(o.contact ?? undefined),
        amount: money(o.amount_minor, o.currency),
        probability: o.probability,
        next_follow_up: o.next_action_date
          ? {
              date: o.next_action_date,
              note: o.next_action_note,
              days_overdue: daysOverdue(o.next_action_date, input.today),
            }
          : null,
        lost_reason: o.lost_reason ? fr.lostReasons[o.lost_reason] : null,
      })),
    })),
  }
}

export function stageList(stages: Stage[]) {
  return { stages: [...stages].sort((a, b) => a.position - b.position).map(stageOut) }
}

// ---------------------------------------------------------------------------
// get_dashboard
// ---------------------------------------------------------------------------

export const PERIOD_LABELS: Record<DashboardPeriod, string> = {
  month: 'ce mois',
  previousMonth: 'le mois dernier',
  quarter: 'les 3 derniers mois',
  year: 'cette année',
}

export function dashboard(input: {
  profile: Profile
  opportunities: Opportunity[]
  contacts: Contact[]
  stages: Stage[]
  period: DashboardPeriod
  today: string
}) {
  const { profile, opportunities, contacts, stages, period, today } = input
  const currency = profile.default_currency
  const range = periodRange(period, today)
  const stats = dashboardStats({ opportunities, contacts, stages, currency, range, today })
  const goal = goalProgress({
    goalMinor: profile.monthly_goal_minor,
    chargesMinor: profile.monthly_charges_minor,
    workingDays: profile.working_days_per_month,
    wonMinor: wonInRange(opportunities, periodRange('month', today), currency),
    averageDealMinor: averageDeal(opportunities, stages, today, currency),
  })
  const m = (minor: number) => money(minor, currency)
  return {
    period: { key: period, label: PERIOD_LABELS[period], start: range.start, end: range.end },
    currency,
    signed_revenue: { ...m(stats.signedMinor), deals: stats.signedCount },
    weighted_pipeline: { ...m(stats.pipelineWeightedMinor), gross: m(stats.pipelineGrossMinor) },
    conversion: {
      won: stats.wonCount,
      lost: stats.lostCount,
      rate_percent: stats.conversion === null ? null : Math.round(stats.conversion * 1000) / 10,
    },
    overdue_follow_ups: stats.overdue,
    sources: stats.sources.map((s) => ({
      source: fr.sources[s.source],
      contacts: s.contacts,
      clients: s.clients,
      signed: m(s.signedMinor),
    })),
    other_currencies_not_counted: stats.excluded,
    monthly_goal: goal
      ? {
          goal: m(goal.goal),
          won_this_month: m(goal.won),
          progress_percent: Math.round(goal.ratio * 1000) / 10,
          remaining: m(goal.remaining),
          deals_remaining: goal.dealsRemaining,
          monthly_charges: goal.charges === null ? null : m(goal.charges),
          min_daily_rate: goal.minTjm === null ? null : m(goal.minTjm),
          goal_daily_rate: m(goal.goalTjm),
          working_days_per_month: profile.working_days_per_month,
        }
      : null,
  }
}

/**
 * Tableau de bord (docs/SPEC_V2.md §3.3). Fonctions pures.
 * Les sommes ne comptent que la devise par défaut ; les autres sont signalées.
 */
import { addDays, toDateString, type DateString } from './followUp.js'
import { weightedAmount } from './money.js'
import { countOverdue } from './today.js'
import type { ContactSource, StageKind } from '@/types/database'

export type DashboardPeriod = 'month' | 'previousMonth' | 'quarter' | 'year'
export const DASHBOARD_PERIODS: DashboardPeriod[] = ['month', 'previousMonth', 'quarter', 'year']

export type DateRange = { start: DateString; end: DateString }

type StageLike = { id: string; kind: StageKind; position: number }
type OpportunityLike = {
  contact_id: string
  stage_id: string
  amount_minor: number
  currency: string
  probability: number
  won_at: string | null
  lost_at: string | null
  next_action_date: string | null
}
type ContactLike = { id: string; source: ContactSource; created_at: string }

const pad = (n: number) => String(n).padStart(2, '0')
const monthStart = (year: number, month: number) => {
  // month peut sortir de 1–12 : on normalise.
  const d = new Date(Date.UTC(year, month - 1, 1))
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-01`
}
const parts = (date: DateString) => date.split('-').map(Number) as [number, number, number]

/** Bornes incluses de la période, dans le fuseau local (dates YYYY-MM-DD). */
export function periodRange(period: DashboardPeriod, today: DateString): DateRange {
  const [y, m] = parts(today)
  switch (period) {
    case 'month':
      return { start: monthStart(y, m), end: today }
    case 'previousMonth':
      return { start: monthStart(y, m - 1), end: addDays(monthStart(y, m), -1) }
    case 'quarter':
      return { start: monthStart(y, m - 2), end: today }
    case 'year':
      return { start: `${y}-01-01`, end: today }
  }
}

/** Horodatage ISO → date locale YYYY-MM-DD. */
export function localDate(iso: string): DateString {
  return toDateString(new Date(iso))
}

const inRange = (iso: string | null, range: DateRange): boolean => {
  if (!iso) return false
  const d = localDate(iso)
  return d >= range.start && d <= range.end
}

/** Σ des gains dans la période, devise par défaut. */
export function wonInRange(
  opportunities: OpportunityLike[],
  range: DateRange,
  currency: string,
): number {
  return opportunities
    .filter((o) => o.currency === currency && inRange(o.won_at, range))
    .reduce((sum, o) => sum + o.amount_minor, 0)
}

/**
 * Montant moyen d'une affaire : gains des 6 derniers mois, sinon opportunités ouvertes,
 * sinon null.
 */
export function averageDeal(
  opportunities: OpportunityLike[],
  stages: StageLike[],
  today: DateString,
  currency: string,
): number | null {
  const [y, m] = parts(today)
  const sixMonths = { start: monthStart(y, m - 5), end: today }
  const open = new Set(stages.filter((s) => s.kind === 'open').map((s) => s.id))
  const mine = opportunities.filter((o) => o.currency === currency && o.amount_minor > 0)
  const won = mine.filter((o) => inRange(o.won_at, sixMonths))
  const pool = won.length > 0 ? won : mine.filter((o) => open.has(o.stage_id))
  if (pool.length === 0) return null
  return Math.round(pool.reduce((sum, o) => sum + o.amount_minor, 0) / pool.length)
}

export type SourceStats = {
  source: ContactSource
  contacts: number
  clients: number
  signedMinor: number
}

export type DashboardStats = {
  signedMinor: number
  signedCount: number
  pipelineWeightedMinor: number
  pipelineGrossMinor: number
  wonCount: number
  lostCount: number
  /** gagnées / (gagnées + perdues), null si aucune clôture. */
  conversion: number | null
  sources: SourceStats[]
  /** Opportunités dans une autre devise, non comptées dans les sommes. */
  excluded: { currency: string; count: number }[]
  overdue: number
}

export function dashboardStats(input: {
  opportunities: OpportunityLike[]
  contacts: ContactLike[]
  stages: StageLike[]
  currency: string
  range: DateRange
  today: DateString
}): DashboardStats {
  const { opportunities, contacts, stages, currency, range, today } = input
  const kind = new Map(stages.map((s) => [s.id, s.kind]))
  const isOpen = (o: OpportunityLike) => kind.get(o.stage_id) === 'open'
  const wonIn = (o: OpportunityLike) => kind.get(o.stage_id) === 'won' && inRange(o.won_at, range)
  const lostIn = (o: OpportunityLike) =>
    kind.get(o.stage_id) === 'lost' && inRange(o.lost_at, range)

  const counted = opportunities.filter((o) => o.currency === currency)
  const signed = counted.filter(wonIn)
  const open = counted.filter(isOpen)
  const wonCount = opportunities.filter(wonIn).length
  const lostCount = opportunities.filter(lostIn).length

  const excludedMap = new Map<string, number>()
  for (const o of opportunities) {
    if (o.currency !== currency && (isOpen(o) || wonIn(o) || lostIn(o))) {
      excludedMap.set(o.currency, (excludedMap.get(o.currency) ?? 0) + 1)
    }
  }

  const clients = new Set(
    opportunities.filter((o) => kind.get(o.stage_id) === 'won').map((o) => o.contact_id),
  )
  const sourceOf = new Map(contacts.map((c) => [c.id, c.source]))
  const bySource = new Map<ContactSource, SourceStats>()
  const entry = (source: ContactSource) => {
    let row = bySource.get(source)
    if (!row) {
      row = { source, contacts: 0, clients: 0, signedMinor: 0 }
      bySource.set(source, row)
    }
    return row
  }
  for (const c of contacts) {
    if (!inRange(c.created_at, range)) continue
    const row = entry(c.source)
    row.contacts += 1
    if (clients.has(c.id)) row.clients += 1
  }
  for (const o of signed) {
    const source = sourceOf.get(o.contact_id)
    if (source) entry(source).signedMinor += o.amount_minor
  }

  return {
    signedMinor: signed.reduce((sum, o) => sum + o.amount_minor, 0),
    signedCount: signed.length,
    pipelineWeightedMinor: open.reduce(
      (sum, o) => sum + weightedAmount(o.amount_minor, o.probability),
      0,
    ),
    pipelineGrossMinor: open.reduce((sum, o) => sum + o.amount_minor, 0),
    wonCount,
    lostCount,
    conversion: wonCount + lostCount === 0 ? null : wonCount / (wonCount + lostCount),
    sources: [...bySource.values()].sort(
      (a, b) => b.signedMinor - a.signedMinor || b.contacts - a.contacts,
    ),
    excluded: [...excludedMap].map(([cur, count]) => ({ currency: cur, count })),
    overdue: countOverdue(opportunities, stages, today),
  }
}

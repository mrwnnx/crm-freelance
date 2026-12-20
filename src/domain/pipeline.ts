/**
 * Règles du kanban : colonnes, totaux, filtre « 30 derniers jours » pour
 * Gagné / Perdu et recherche. Fonctions pures, sans React ni Supabase.
 */
import { normalizeText } from './contacts.js'
import type { StageKind } from '@/types/database'

export const CLOSED_WINDOW_DAYS = 30

type StageLike = { id: string; kind: StageKind; position: number }

export type PipelineItem = {
  id: string
  stage_id: string
  title: string
  amount_minor: number
  currency: string
  won_at: string | null
  lost_at: string | null
  contact: { name: string; company: string | null } | null
}

/** Une opportunité gagnée/perdue n'est montrée que si elle a été fermée il y a ≤ 30 jours. */
export function isRecentlyClosed(
  item: Pick<PipelineItem, 'won_at' | 'lost_at'>,
  now: Date,
  windowDays: number = CLOSED_WINDOW_DAYS,
): boolean {
  const closedAt = item.won_at ?? item.lost_at
  if (!closedAt) return true
  return now.getTime() - new Date(closedAt).getTime() <= windowDays * 86_400_000
}

/** Recherche par titre, nom du contact ou entreprise (sans accents ni casse). */
export function matchesPipelineSearch(item: PipelineItem, query: string): boolean {
  const q = normalizeText(query)
  if (!q) return true
  return [item.title, item.contact?.name, item.contact?.company].some(
    (field) => field && normalizeText(field).includes(q),
  )
}

/** Somme des montants dans la devise donnée ; les autres devises sont exclues. */
export function totalInCurrency(
  items: Pick<PipelineItem, 'amount_minor' | 'currency'>[],
  currency: string,
): number {
  return items.reduce((sum, i) => (i.currency === currency ? sum + i.amount_minor : sum), 0)
}

export type Column<S, T> = { stage: S; items: T[]; total: number }

/**
 * Regroupe les opportunités par étape (ordre `position`) après recherche et
 * filtre des étapes fermées.
 */
export function buildColumns<S extends StageLike, T extends PipelineItem>(
  stages: S[],
  items: T[],
  options: { currency: string; query?: string; showAllClosed?: boolean; now?: Date },
): Column<S, T>[] {
  const now = options.now ?? new Date()
  const sorted = [...stages].sort((a, b) => a.position - b.position)
  return sorted.map((stage) => {
    const stageItems = items.filter(
      (i) =>
        i.stage_id === stage.id &&
        matchesPipelineSearch(i, options.query ?? '') &&
        (stage.kind === 'open' || options.showAllClosed || isRecentlyClosed(i, now)),
    )
    return { stage, items: stageItems, total: totalInCurrency(stageItems, options.currency) }
  })
}

/** Résumé d'en-tête : nombre d'opportunités en cours et total en devise par défaut. */
export function openSummary<S extends StageLike, T extends PipelineItem>(
  stages: S[],
  items: T[],
  currency: string,
): { count: number; total: number } {
  const open = new Set(stages.filter((s) => s.kind === 'open').map((s) => s.id))
  const openItems = items.filter((i) => open.has(i.stage_id))
  return { count: openItems.length, total: totalInCurrency(openItems, currency) }
}

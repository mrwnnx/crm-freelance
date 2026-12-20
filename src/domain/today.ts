/**
 * Vue « Aujourd'hui » : relances groupées et résumé du pipeline en cours.
 * Fonctions pures, sans React ni Supabase.
 */
import { diffDays, followUpBucket, type DateString } from './followUp.js'
import { weightedAmount } from './money.js'
import type { StageKind } from '@/types/database'

type StageLike = { id: string; kind: StageKind; position: number }

type FollowUpLike = {
  stage_id: string
  next_action_date: string | null
}

export type FollowUpGroups<T> = { overdue: T[]; today: T[]; upcoming: T[] }

/**
 * Relances à faire, plus ancienne date d'abord : étapes en cours, et opportunités
 * perdues à recontacter (« Me rappeler dans 6 mois »). Jamais les gagnées.
 */
export function openFollowUps<T extends FollowUpLike>(items: T[], stages: StageLike[]): T[] {
  const open = new Set(stages.filter((s) => s.kind !== 'won').map((s) => s.id))
  return items
    .filter((i) => open.has(i.stage_id) && i.next_action_date)
    .sort((a, b) => String(a.next_action_date).localeCompare(String(b.next_action_date)))
}

/** En retard / Aujourd'hui / Cette semaine (7 prochains jours). */
export function groupFollowUps<T extends FollowUpLike>(
  items: T[],
  stages: StageLike[],
  today: DateString,
): FollowUpGroups<T> {
  const groups: FollowUpGroups<T> = { overdue: [], today: [], upcoming: [] }
  for (const item of openFollowUps(items, stages)) {
    const bucket = followUpBucket(item.next_action_date, today)
    if (bucket === 'overdue' || bucket === 'today' || bucket === 'upcoming') {
      groups[bucket].push(item)
    }
  }
  return groups
}

/** Nombre de relances en retard (badge de la navigation). */
export function countOverdue(items: FollowUpLike[], stages: StageLike[], today: DateString) {
  return openFollowUps(items, stages).filter((i) => diffDays(today, String(i.next_action_date)) < 0)
    .length
}

type Amounted = FollowUpLike & { amount_minor: number; currency: string; probability: number }

export type StageSummary<S> = { stage: S; count: number; total: number }

/**
 * « Pipeline en cours » : nombre et total par étape ouverte, et CA en cours
 * pondéré (Σ montant × probabilité). Seule la devise par défaut est comptée.
 */
export function pipelineSummary<S extends StageLike>(
  stages: S[],
  items: Amounted[],
  currency: string,
): { stages: StageSummary<S>[]; weighted: number } {
  const open = [...stages].filter((s) => s.kind === 'open').sort((a, b) => a.position - b.position)
  let weighted = 0
  const rows = open.map((stage) => {
    const inStage = items.filter((i) => i.stage_id === stage.id && i.currency === currency)
    for (const i of inStage) weighted += weightedAmount(i.amount_minor, i.probability)
    return {
      stage,
      count: items.filter((i) => i.stage_id === stage.id).length,
      total: inStage.reduce((sum, i) => sum + i.amount_minor, 0),
    }
  })
  return { stages: rows, weighted }
}

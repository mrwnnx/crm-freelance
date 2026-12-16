import type { StageKind } from '@/types/database'

type StageLike = { kind: StageKind; default_probability: number }

type OpportunityLike = {
  probability: number
  probability_overridden: boolean
  next_action_date: string | null
  next_action_note: string | null
}

export function clampProbability(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(100, Math.max(0, Math.round(value)))
}

/** À la création : valeur de l'étape, non modifiée à la main. */
export function initialProbability(stage: StageLike) {
  return { probability: stage.default_probability, probability_overridden: false }
}

/** Saisie manuelle → marquée « modifiée à la main ». */
export function manualProbability(value: number) {
  return { probability: clampProbability(value), probability_overridden: true }
}

/** « Revenir à la valeur de l'étape ». */
export function resetProbability(stage: StageLike) {
  return initialProbability(stage)
}

/**
 * Copie côté client des règles de la fonction SQL move_opportunity_to_stage,
 * pour la mise à jour optimiste du kanban. La base reste la référence.
 */
export function applyStageMove<T extends OpportunityLike>(
  opp: T,
  from: StageLike,
  to: StageLike,
): T {
  const bothOpen = from.kind === 'open' && to.kind === 'open'
  let probability: number
  if (to.kind === 'won') probability = 100
  else if (to.kind === 'lost') probability = 0
  else if (opp.probability_overridden && from.kind === 'open') probability = opp.probability
  else probability = to.default_probability

  const stillOpen = to.kind === 'open'
  return {
    ...opp,
    probability,
    probability_overridden: bothOpen ? opp.probability_overridden : false,
    next_action_date: stillOpen ? opp.next_action_date : null,
    next_action_note: stillOpen ? opp.next_action_note : null,
  }
}

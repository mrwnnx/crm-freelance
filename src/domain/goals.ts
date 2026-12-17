/**
 * Objectif du mois et TJM (docs/SPEC_V2.md §3.3). Montants en unités mineures.
 */

export type GoalTone = 'warning' | 'info' | 'success'

export type GoalProgress = {
  goal: number
  charges: number | null
  won: number
  /** Avancement réel (peut dépasser 1). */
  ratio: number
  /** Échelle de la barre : max(objectif, charges). */
  scaleMax: number
  /** Position (0–100) du réalisé, des charges et de l'objectif sur la barre. */
  barPercent: number
  chargesPercent: number | null
  goalPercent: number
  remaining: number
  dealsRemaining: number | null
  minTjm: number | null
  goalTjm: number
  tone: GoalTone
}

const percent = (value: number, max: number) => Math.min(100, Math.round((value / max) * 1000) / 10)

/** null tant qu'aucun objectif (> 0) n'est fixé. */
export function goalProgress(input: {
  goalMinor: number | null
  chargesMinor: number | null
  workingDays: number
  wonMinor: number
  averageDealMinor: number | null
}): GoalProgress | null {
  const goal = input.goalMinor
  if (!goal || goal <= 0) return null
  const charges = input.chargesMinor && input.chargesMinor > 0 ? input.chargesMinor : null
  const days = Math.max(1, input.workingDays)
  const won = input.wonMinor
  const scaleMax = Math.max(goal, charges ?? 0)
  const remaining = Math.max(0, goal - won)
  const avg = input.averageDealMinor && input.averageDealMinor > 0 ? input.averageDealMinor : null

  const tone: GoalTone =
    won >= goal ? 'success' : charges !== null && won < charges ? 'warning' : 'info'

  return {
    goal,
    charges,
    won,
    ratio: won / goal,
    scaleMax,
    barPercent: percent(won, scaleMax),
    chargesPercent: charges === null ? null : percent(charges, scaleMax),
    goalPercent: percent(goal, scaleMax),
    remaining,
    dealsRemaining: avg === null ? null : Math.ceil(remaining / avg),
    minTjm: charges === null ? null : Math.ceil(charges / days),
    goalTjm: Math.ceil(goal / days),
    tone,
  }
}

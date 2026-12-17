import { averageDeal, periodRange, wonInRange } from '@/domain/dashboard'
import { todayString } from '@/domain/followUp'
import { goalProgress, type GoalProgress } from '@/domain/goals'
import { useOpportunities } from '@/features/opportunities/hooks'
import { useStages } from '@/features/pipeline/hooks'
import { useProfile } from '@/features/settings/hooks'

/** Objectif du mois courant (null sans objectif ou tant que les données chargent). */
export function useGoal(): {
  progress: GoalProgress | null
  ready: boolean
  currency: string
  workingDays: number
} {
  const profile = useProfile()
  const opportunities = useOpportunities()
  const stages = useStages()
  const currency = profile.data?.default_currency ?? 'TND'
  const workingDays = profile.data?.working_days_per_month ?? 20
  const ready = Boolean(profile.data && opportunities.data && stages.data)
  if (!profile.data || !opportunities.data || !stages.data) {
    return { progress: null, ready, currency, workingDays }
  }
  const today = todayString()
  const progress = goalProgress({
    goalMinor: profile.data.monthly_goal_minor,
    chargesMinor: profile.data.monthly_charges_minor,
    workingDays,
    wonMinor: wonInRange(opportunities.data, periodRange('month', today), currency),
    averageDealMinor: averageDeal(opportunities.data, stages.data, today, currency),
  })
  return { progress, ready, currency, workingDays }
}

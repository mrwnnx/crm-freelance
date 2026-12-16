import { todayString } from '@/domain/followUp'
import { countOverdue } from '@/domain/today'
import { useOpportunities } from '@/features/opportunities/hooks'
import { useStages } from '@/features/pipeline/hooks'

/** Nombre de relances en retard (badge rouge de la navigation). */
export function useOverdueCount(): number {
  const opportunities = useOpportunities()
  const stages = useStages()
  if (!opportunities.data || !stages.data) return 0
  return countOverdue(opportunities.data, stages.data, todayString())
}

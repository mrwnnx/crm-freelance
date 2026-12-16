import { useQuery } from '@tanstack/react-query'

import { listStages } from '@/data/stages'
import { queryKeys } from '@/lib/queryKeys'

export function useStages() {
  return useQuery({ queryKey: queryKeys.stages, queryFn: listStages, staleTime: 5 * 60_000 })
}

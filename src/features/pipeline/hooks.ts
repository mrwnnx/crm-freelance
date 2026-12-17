import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  createStage,
  deleteStage,
  listStages,
  reorderStages,
  updateStage,
  type StagePatch,
} from '@/data/stages'
import { newStagePosition, orderedStageIds } from '@/domain/stages'
import { queryKeys } from '@/lib/queryKeys'
import type { Stage } from '@/types/database'

export function useStages() {
  return useQuery({ queryKey: queryKeys.stages, queryFn: listStages, staleTime: 5 * 60_000 })
}

function useInvalidateStages() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: queryKeys.stages })
}

export function useUpdateStage() {
  const invalidate = useInvalidateStages()
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: StagePatch }) => updateStage(id, patch),
    onSettled: invalidate,
  })
}

/** Ajoute une étape en cours juste avant Gagné, puis renumérote. */
export function useAddStage() {
  const invalidate = useInvalidateStages()
  return useMutation({
    mutationFn: async ({ stages, name }: { stages: Stage[]; name: string }) => {
      const created = await createStage({
        name,
        position: newStagePosition(stages),
        default_probability: 50,
      })
      await reorderStages(orderedStageIds([...stages, created]))
      return created
    },
    onSettled: invalidate,
  })
}

export function useReorderStages() {
  const invalidate = useInvalidateStages()
  return useMutation({ mutationFn: (ids: string[]) => reorderStages(ids), onSettled: invalidate })
}

export function useDeleteStage() {
  const invalidate = useInvalidateStages()
  return useMutation({ mutationFn: (id: string) => deleteStage(id), onSettled: invalidate })
}

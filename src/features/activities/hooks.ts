import { useMutation, useQueryClient } from '@tanstack/react-query'

import { createActivity, type ActivityInput } from '@/data/activities'
import { queryKeys } from '@/lib/queryKeys'

/** Ajout manuel d'un échange (fiche contact ou fiche opportunité). */
export function useCreateActivity() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ActivityInput) => createActivity(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.activities })
      void queryClient.invalidateQueries({ queryKey: queryKeys.contacts })
    },
  })
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  createTemplate,
  deleteTemplate,
  listTemplates,
  updateTemplate,
  type TemplateInput,
  type TemplatePatch,
} from '@/data/templates'
import { movePositions } from '@/domain/templates'
import { useAuth } from '@/features/auth/authContext'
import { queryKeys } from '@/lib/queryKeys'
import type { MessageTemplate } from '@/types/database'

export function useTemplates() {
  const { user } = useAuth()
  return useQuery({ queryKey: queryKeys.templates, queryFn: listTemplates, enabled: Boolean(user) })
}

function useInvalidateTemplates() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: queryKeys.templates })
}

export function useCreateTemplate() {
  const invalidate = useInvalidateTemplates()
  return useMutation({
    mutationFn: (input: TemplateInput) => createTemplate(input),
    onSettled: invalidate,
  })
}

export function useUpdateTemplate() {
  const invalidate = useInvalidateTemplates()
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: TemplatePatch }) => updateTemplate(id, patch),
    onSettled: invalidate,
  })
}

export function useDeleteTemplate() {
  const invalidate = useInvalidateTemplates()
  return useMutation({
    mutationFn: (id: string) => deleteTemplate(id),
    onSettled: invalidate,
  })
}

/** Monte ou descend un modèle dans son canal (renumérote les positions). */
export function useMoveTemplate() {
  const invalidate = useInvalidateTemplates()
  return useMutation({
    mutationFn: async ({
      templates,
      id,
      direction,
    }: {
      templates: MessageTemplate[]
      id: string
      direction: -1 | 1
    }) => {
      for (const { id: itemId, position } of movePositions(templates, id, direction)) {
        await updateTemplate(itemId, { position })
      }
    },
    onSettled: invalidate,
  })
}

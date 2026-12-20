import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  approveConsent,
  denyConsent,
  getConsentRequest,
  listClaudeGrants,
  revokeClaudeGrant,
} from '@/data/oauth'
import { useAuth } from '@/features/auth/authContext'
import { queryKeys } from '@/lib/queryKeys'

export function useClaudeGrants() {
  const { user } = useAuth()
  return useQuery({
    queryKey: queryKeys.claudeGrants,
    queryFn: listClaudeGrants,
    enabled: Boolean(user),
  })
}

export function useRevokeClaudeGrant() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (clientId: string) => revokeClaudeGrant(clientId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.claudeGrants }),
  })
}

export function useConsentRequest(authorizationId: string | null) {
  return useQuery({
    queryKey: ['claude-consent', authorizationId],
    queryFn: () => getConsentRequest(authorizationId ?? ''),
    enabled: Boolean(authorizationId),
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
  })
}

export function useConsentDecision() {
  return useMutation({
    mutationFn: ({ authorizationId, approve }: { authorizationId: string; approve: boolean }) =>
      approve ? approveConsent(authorizationId) : denyConsent(authorizationId),
  })
}

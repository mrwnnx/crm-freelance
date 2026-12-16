import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { getProfile, updateProfile, type ProfilePatch } from '@/data/profile'
import { useAuth } from '@/features/auth/authContext'
import { queryKeys } from '@/lib/queryKeys'

export function useProfile() {
  const { user } = useAuth()
  return useQuery({ queryKey: queryKeys.profile, queryFn: getProfile, enabled: Boolean(user) })
}

export function useUpdateProfile() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (patch: ProfilePatch) => {
      if (!user) throw new Error('Not signed in')
      return updateProfile(user.id, patch)
    },
    onSuccess: (profile) => queryClient.setQueryData(queryKeys.profile, profile),
  })
}

/** Préférences avec valeurs par défaut tant que le profil charge. */
export function usePreferences() {
  const { data } = useProfile()
  return {
    firstName: data?.first_name ?? '',
    currency: data?.default_currency ?? 'TND',
    countryCode: data?.default_country_code ?? '216',
    followUpDays: data?.follow_up_default_days ?? 3,
  }
}

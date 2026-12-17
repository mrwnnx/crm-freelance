import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useLanguage } from '@/app/language'
import { getProfile, updateProfile, type ProfilePatch } from '@/data/profile'
import { listStages, updateStage } from '@/data/stages'
import { listTemplates, updateTemplate } from '@/data/templates'
import { localizeDefaults } from '@/domain/localizeDefaults'
import { useAuth } from '@/features/auth/authContext'
import { catalog, type Language } from '@/i18n'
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

/**
 * Enregistre la langue dans le profil, puis l'affiche.
 * `first` : premier choix. Les étapes et modèles par défaut, créés en français par la base
 * et jamais modifiés, passent alors dans la langue choisie.
 */
export function useSaveLanguage() {
  const { user } = useAuth()
  const { setLanguage } = useLanguage()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ language, first }: { language: Language; first: boolean }) => {
      if (!user) throw new Error('Not signed in')
      if (first && language !== 'fr') {
        const [stages, templates] = await Promise.all([listStages(), listTemplates()])
        const changes = localizeDefaults({
          stages,
          templates,
          from: catalog('fr').defaults,
          to: catalog(language).defaults,
        })
        await Promise.all([
          ...changes.stages.map((s) => updateStage(s.id, { name: s.name })),
          ...changes.templates.map((t) =>
            updateTemplate(t.id, { name: t.name, subject: t.subject, body: t.body }),
          ),
        ])
      }
      return updateProfile(user.id, { language })
    },
    onSuccess: (profile, { language }) => {
      queryClient.setQueryData(queryKeys.profile, profile)
      setLanguage(language)
      void queryClient.invalidateQueries({ queryKey: queryKeys.stages })
      void queryClient.invalidateQueries({ queryKey: queryKeys.templates })
    },
  })
}

import { useMutation, useQueryClient } from '@tanstack/react-query'

import { updateProfile } from '@/data/profile'
import { listStages, updateStage } from '@/data/stages'
import { listTemplates, updateTemplate } from '@/data/templates'
import { localizeStages, localizeTemplates } from '@/domain/defaultContent'
import { useAuth } from '@/features/auth/authContext'
import { messagesFor, setLocale, type Locale } from '@/i18n'
import { queryKeys } from '@/lib/queryKeys'

/**
 * Traduit les étapes et modèles créés en français par la base, s'ils n'ont pas été modifiés.
 * Seulement au premier choix de langue. Jamais les contacts, notes ou projets.
 */
async function localizeDefaultContent(locale: Locale) {
  if (locale === 'fr') return
  const from = messagesFor('fr').defaults
  const to = messagesFor(locale).defaults
  const [stages, templates] = await Promise.all([listStages(), listTemplates()])
  await Promise.all([
    ...localizeStages(stages, from, to).map(({ id, name }) => updateStage(id, { name })),
    ...localizeTemplates(templates, from, to).map(({ id, ...patch }) => updateTemplate(id, patch)),
  ])
}

type ChooseLanguageInput = { locale: Locale; firstChoice: boolean }

/** Enregistre la langue dans le profil, puis l'applique à l'interface. */
export function useChooseLanguage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ locale, firstChoice }: ChooseLanguageInput) => {
      if (!user) throw new Error('Not signed in')
      if (firstChoice) {
        try {
          await localizeDefaultContent(locale)
        } catch {
          // Les textes par défaut restent en français : rien de bloquant.
        }
      }
      return updateProfile(user.id, { language: locale })
    },
    onSuccess: async (profile, { locale, firstChoice }) => {
      queryClient.setQueryData(queryKeys.profile, profile)
      if (firstChoice) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: queryKeys.stages }),
          queryClient.invalidateQueries({ queryKey: queryKeys.templates }),
        ])
      }
      setLocale(locale)
    },
  })
}

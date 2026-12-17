import { Fragment, useCallback, useMemo, useState, type ReactNode } from 'react'

import { useProfile } from '@/features/settings/hooks'
import { applyLanguage, initialLanguage, isLanguage, storeLanguage, type Language } from '@/i18n'

import { LanguageContext } from './language'

function startLanguage(): Language {
  const language = initialLanguage()
  applyLanguage(language)
  return language
}

/**
 * Langue de l'interface. Avant la connexion : copie du navigateur, sinon langue du
 * navigateur (fr, en), sinon français. Connecté : langue du profil, dès qu'elle est choisie.
 * Un changement de langue remonte l'arbre (clé) : tous les textes sont relus.
 */
export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(startLanguage)
  const { data: profile } = useProfile()
  const profileLanguage = isLanguage(profile?.language) ? profile.language : null

  const setLanguage = useCallback((next: Language) => {
    applyLanguage(next)
    storeLanguage(next)
    setLanguageState(next)
  }, [])

  // La langue du profil l'emporte (autre appareil, autre navigateur).
  if (profileLanguage && profileLanguage !== language) setLanguage(profileLanguage)

  const value = useMemo(() => ({ language, setLanguage }), [language, setLanguage])

  return (
    <LanguageContext.Provider value={value}>
      <Fragment key={language}>{children}</Fragment>
    </LanguageContext.Provider>
  )
}

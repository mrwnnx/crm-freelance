import { createContext, useContext } from 'react'

import type { Language } from '@/i18n'

export type LanguageContextValue = {
  language: Language
  /** Change la langue affichée (et la copie du navigateur). Ne touche pas au profil. */
  setLanguage: (language: Language) => void
}

export const LanguageContext = createContext<LanguageContextValue | null>(null)

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLanguage must be used inside <I18nProvider>')
  return ctx
}

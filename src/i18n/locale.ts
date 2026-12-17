/**
 * Langue de l'interface. Le choix est gardé dans le profil (profiles.language)
 * et copié dans le navigateur pour afficher l'écran de connexion dans la bonne langue.
 */
export const LOCALES = ['fr', 'en'] as const
export type Locale = (typeof LOCALES)[number]

export const DEFAULT_LOCALE: Locale = 'fr'
export const LOCALE_STORAGE_KEY = 'crm-language'

/** Nom de chaque langue, écrit dans cette langue. */
export const LOCALE_NAMES: Record<Locale, string> = {
  fr: 'Français',
  en: 'English',
}

/** Locale Intl (nombres, montants). */
export const INTL_LOCALES: Record<Locale, string> = {
  fr: 'fr-TN',
  en: 'en-US',
}

/** Séparateur décimal des saisies de montants. */
export const DECIMAL_SEPARATORS: Record<Locale, ',' | '.'> = {
  fr: ',',
  en: '.',
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value)
}

/** Sens de lecture. */
export function localeDir(locale: Locale): 'ltr' | 'rtl' {
  return locale === ('ar' as Locale) ? 'rtl' : 'ltr'
}

/** Langue du navigateur si on la propose, sinon le français. */
export function browserLocale(languages: readonly string[]): Locale {
  for (const language of languages) {
    const base = language.toLowerCase().split('-')[0]
    if (isLocale(base)) return base
  }
  return DEFAULT_LOCALE
}

/** Langue de départ : celle gardée dans le navigateur, sinon celle du navigateur. */
export function initialLocale(stored: string | null, languages: readonly string[] = []): Locale {
  return isLocale(stored) ? stored : browserLocale(languages)
}

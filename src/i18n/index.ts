/**
 * Langue de l'interface (fr, en, ar).
 *
 * `texts` est l'objet de textes à importer partout. Ses sous-objets gardent la même
 * identité quand la langue change : `const t = texts.pipeline` reste valable et lit
 * la nouvelle langue au prochain rendu. Ne jamais lire une chaîne au chargement d'un
 * module (ex. `const label = texts.nav.today` en dehors d'une fonction) : elle resterait
 * figée. Un test vérifie cette règle (src/i18n/i18n.test.ts).
 */
import { ar } from './ar'
import { en } from './en'
import { fr, type Messages } from './fr'

export type { Messages } from './fr'

export const LANGUAGES = ['fr', 'en', 'ar'] as const
export type Language = (typeof LANGUAGES)[number]

export const LANGUAGE_STORAGE_KEY = 'crm-language'

/** Nom de chaque langue dans sa propre langue (sélecteurs). */
export const LANGUAGE_NAMES: Record<Language, string> = {
  fr: 'Français',
  en: 'English',
  ar: 'العربية',
}

const catalogs: Record<Language, Messages> = { fr, en, ar }

/** Tous les textes d'une langue (sans changer la langue active). */
export function catalog(language: Language): Messages {
  return catalogs[language]
}

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value)
}

/** Copie profonde : les objets sont recréés, les chaînes, fonctions et tableaux partagés. */
function cloneTree<T>(value: T): T {
  if (!isPlainObject(value)) return value
  const out: Record<string, unknown> = {}
  for (const [key, child] of Object.entries(value)) out[key] = cloneTree(child)
  return out as T
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Remplace les valeurs de `target` par celles de `source`, sans changer l'identité des objets. */
function assignTree(target: Record<string, unknown>, source: Record<string, unknown>) {
  for (const [key, value] of Object.entries(source)) {
    const current = target[key]
    if (isPlainObject(current) && isPlainObject(value)) assignTree(current, value)
    else target[key] = cloneTree(value)
  }
}

/** Textes de la langue active. */
export const texts: Messages = cloneTree(fr)

let current: Language = 'fr'

export function getLanguage(): Language {
  return current
}

/** Change la langue active (textes, <html lang dir>). Ne déclenche pas de rendu. */
export function applyLanguage(language: Language) {
  current = language
  assignTree(texts as unknown as Record<string, unknown>, catalogs[language])
  if (typeof document !== 'undefined') {
    document.documentElement.lang = language
    document.documentElement.dir = textDirection(language)
  }
}

export function textDirection(language: Language): 'ltr' | 'rtl' {
  return language === 'fr' || language === 'en' ? 'ltr' : 'rtl'
}

/** Locale Intl des nombres : chiffres 0-9 dans toutes les langues. */
export function numberLocale(language: Language = current): string {
  return { fr: 'fr-TN', en: 'en-US', ar: 'ar-u-nu-latn' }[language]
}

/** Copie gardée dans le navigateur (écran de connexion, premier rendu). */
export function readStoredLanguage(): Language | null {
  try {
    const value = localStorage.getItem(LANGUAGE_STORAGE_KEY)
    return isLanguage(value) ? value : null
  } catch {
    return null
  }
}

export function storeLanguage(language: Language) {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language)
  } catch {
    // Stockage indisponible (navigation privée) : la langue reste pour la session.
  }
}

/** Langue du navigateur si c'est fr, en ou ar, sinon le français. */
export function browserLanguage(
  languages: readonly string[] = typeof navigator === 'undefined' ? [] : navigator.languages,
): Language {
  for (const tag of languages) {
    const base = tag.toLowerCase().split('-')[0]
    if (isLanguage(base)) return base
  }
  return 'fr'
}

/** Langue à utiliser avant de connaître le profil. */
export function initialLanguage(): Language {
  return readStoredLanguage() ?? browserLanguage()
}

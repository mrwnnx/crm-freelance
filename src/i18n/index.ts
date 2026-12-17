import { useSyncExternalStore } from 'react'

import { en } from './en'
import { fr, type Messages } from './fr'
import { initialLocale, LOCALE_STORAGE_KEY, localeDir, type Locale } from './locale'

export * from './locale'
export type { Messages } from './fr'

const dictionaries: Record<Locale, Messages> = { fr, en }

function readStoredLocale(): string | null {
  try {
    return localStorage.getItem(LOCALE_STORAGE_KEY)
  } catch {
    return null
  }
}

function browserLanguages(): readonly string[] {
  if (typeof navigator === 'undefined') return []
  return navigator.languages.length > 0 ? navigator.languages : [navigator.language]
}

let current: Locale = initialLocale(readStoredLocale(), browserLanguages())
const listeners = new Set<() => void>()

function applyToDocument(locale: Locale) {
  if (typeof document === 'undefined') return
  document.documentElement.lang = locale
  document.documentElement.dir = localeDir(locale)
}

applyToDocument(current)

export function getLocale(): Locale {
  return current
}

/** Change la langue : textes, <html lang dir>, copie dans le navigateur. */
export function setLocale(next: Locale) {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, next)
  } catch {
    // Stockage indisponible (navigation privée) : la langue reste pour la session.
  }
  if (next === current) return
  current = next
  applyToDocument(next)
  for (const listener of listeners) listener()
}

export function subscribeLocale(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Langue courante ; le composant se met à jour quand elle change. */
export function useLocale(): Locale {
  return useSyncExternalStore(subscribeLocale, getLocale, getLocale)
}

/** Dictionnaire d'une langue donnée (figé). */
export function messagesFor(locale: Locale): Messages {
  return dictionaries[locale]
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Vue « vivante » d'une branche du dictionnaire : chaque lecture va chercher le texte
 * dans la langue courante. Un `const t = m.contacts` gardé au chargement d'un module
 * suit donc les changements de langue.
 */
function live(path: readonly string[]): Record<string, unknown> {
  const children = new Map<string, Record<string, unknown>>()
  const resolve = (): Record<string, unknown> => {
    let node: unknown = dictionaries[current]
    for (const key of path) node = (node as Record<string, unknown>)[key]
    return node as Record<string, unknown>
  }
  const read = (key: string): unknown => {
    const value = resolve()[key]
    if (!isPlainObject(value)) return value
    let child = children.get(key)
    if (!child) {
      child = live([...path, key])
      children.set(key, child)
    }
    return child
  }
  return new Proxy({} as Record<string, unknown>, {
    get: (_target, key) => (typeof key === 'string' ? read(key) : undefined),
    has: (_target, key) => typeof key === 'string' && key in resolve(),
    ownKeys: () => Reflect.ownKeys(resolve()),
    getOwnPropertyDescriptor: (_target, key) =>
      typeof key === 'string' && Object.hasOwn(resolve(), key)
        ? { value: read(key), enumerable: true, configurable: true, writable: false }
        : undefined,
  })
}

/** Textes de l'interface dans la langue courante. */
export const m = live([]) as unknown as Messages

/**
 * Message d'erreur zod lu au moment de la validation (et non au chargement du module),
 * pour suivre la langue courante : `z.string().min(1, tr(() => m.validation.required))`.
 */
export function tr(get: () => string): { error: () => string } {
  return { error: () => get() }
}

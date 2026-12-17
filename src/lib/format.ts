import { format, type Locale } from 'date-fns'
import { ar as arLocale, enUS, fr as frLocale } from 'date-fns/locale'

import {
  diffDays,
  parseDateString,
  toDateString,
  todayString,
  type DateString,
} from '@/domain/followUp'
import * as money from '@/domain/money'
import { getLanguage, numberLocale, textDirection, texts, type Language } from '@/i18n'

const dateLocales: Record<Language, Locale> = { fr: frLocale, en: enUS, ar: arLocale }

/** Locale date-fns de la langue active (sélecteurs de date, etc.). */
export function dateLocale(): Locale {
  return dateLocales[getLanguage()]
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function formatDay(date: DateString, pattern: string) {
  return format(parseDateString(date), pattern, { locale: dateLocale() })
}

/** « Jeu. 17 déc. » · « Thu, Dec 17 » */
export function formatShortDate(date: DateString): string {
  return capitalize(formatDay(date, texts.formats.shortDate))
}

/** « 17 déc. » · « Dec 17 » */
export function formatDayMonth(date: DateString): string {
  return formatDay(date, texts.formats.dayMonth)
}

/** « 2 déc. 2026 » · « Dec 2, 2026 » */
export function formatLongDate(date: DateString): string {
  return formatDay(date, texts.formats.longDate)
}

/** « Mercredi 16 décembre 2026 » · « Wednesday, December 16, 2026 » */
export function formatFullDate(date: DateString): string {
  return capitalize(formatDay(date, texts.formats.fullDate))
}

/** « 19:42 » */
export function formatTime(timestamp: string): string {
  return format(new Date(timestamp), texts.formats.time, { locale: dateLocale() })
}

/** Jour local (YYYY-MM-DD) d'un horodatage. */
export function localDay(timestamp: string): DateString {
  return toDateString(new Date(timestamp))
}

/** « Aujourd'hui », « Hier », « Il y a 3 jours », puis « 12 déc. ». */
export function formatRelativeDay(timestamp: string, today: DateString = todayString()): string {
  const day = localDay(timestamp)
  const ago = diffDays(day, today)
  if (ago <= 0) return texts.dates.today
  if (ago === 1) return texts.dates.yesterday
  if (ago < 7) return texts.dates.daysAgo(ago)
  return formatDayMonth(day)
}

/** Séparateur décimal des saisies de montant : « , » en français, « . » sinon. */
export function decimalSeparator(language: Language = getLanguage()): ',' | '.' {
  return language === 'fr' ? ',' : '.'
}

/** « 6 000 » · « 6,000 » : nombre entier dans la langue active (exemples de saisie). */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat(numberLocale()).format(value)
}

/** « 2 400 DT » · « 2,400 DT », dans la langue active. */
export function formatMoney(minor: number, currency: string): string {
  const text = money.formatMoney(minor, currency, numberLocale())
  // En arabe, le montant reste lisible de gauche à droite (« 2,400 DT ») : texte isolé.
  return textDirection(getLanguage()) === 'rtl' ? `\u2066${text}\u2069` : text
}

/** Saisie d'un montant, avec le séparateur décimal de la langue active. */
export function parseAmount(input: string, currency: string): number | null {
  return money.parseAmount(input, currency, decimalSeparator())
}

/** Valeur d'un champ montant, avec le séparateur décimal de la langue active. */
export function minorToInput(minor: number, currency: string): string {
  return money.minorToInput(minor, currency, decimalSeparator())
}

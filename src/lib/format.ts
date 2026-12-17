import { format } from 'date-fns'
import { enUS, fr as frLocale, type Locale as DateLocale } from 'date-fns/locale'

import {
  diffDays,
  parseDateString,
  toDateString,
  todayString,
  type DateString,
} from '@/domain/followUp'
import {
  formatMoney as formatMoneyIn,
  minorToInput as minorToInputIn,
  parseAmount as parseAmountIn,
} from '@/domain/money'
import { DECIMAL_SEPARATORS, getLocale, INTL_LOCALES, m, type Locale } from '@/i18n'

const DATE_LOCALES: Record<Locale, DateLocale> = { fr: frLocale, en: enUS }

function dateOptions() {
  return { locale: DATE_LOCALES[getLocale()] }
}

/** Montant dans la langue de l'interface : « 2 400 DT », « 2,400 DT ». */
export function formatMoney(minor: number, currency: string): string {
  return formatMoneyIn(minor, currency, INTL_LOCALES[getLocale()])
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** Saisie d'un montant dans la langue de l'interface (« 2 400,5 », « 2,400.5 »). */
export function parseAmount(input: string, currency: string): number | null {
  return parseAmountIn(input, currency, DECIMAL_SEPARATORS[getLocale()])
}

/** Montant à mettre dans un champ de saisie, dans la langue de l'interface. */
export function minorToInput(minor: number, currency: string): string {
  return minorToInputIn(minor, currency, DECIMAL_SEPARATORS[getLocale()])
}

/** Nombre entier avec séparateur de milliers (« 6 000 », « 6,000 »). */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat(INTL_LOCALES[getLocale()]).format(value)
}

/** Pourcentage arrondi : « 40 % », « 40% ». `ratio` entre 0 et 1. */
export function formatPercent(ratio: number): string {
  return new Intl.NumberFormat(INTL_LOCALES[getLocale()], {
    style: 'percent',
    maximumFractionDigits: 0,
  }).format(ratio)
}

/** « Jeu. 17 déc. » · « Thu, Dec 17 » */
export function formatShortDate(date: DateString): string {
  return capitalize(format(parseDateString(date), m.dates.formats.short, dateOptions()))
}

/** « 17 déc. » */
export function formatDayMonth(date: DateString): string {
  return format(parseDateString(date), m.dates.formats.dayMonth, dateOptions())
}

/** « 2 déc. 2026 » */
export function formatLongDate(date: DateString): string {
  return format(parseDateString(date), m.dates.formats.long, dateOptions())
}

/** « Mercredi 16 décembre 2026 » */
export function formatFullDate(date: DateString): string {
  return capitalize(format(parseDateString(date), m.dates.formats.full, dateOptions()))
}

/** « 19:42 » */
export function formatTime(timestamp: string): string {
  return format(new Date(timestamp), m.dates.formats.time, dateOptions())
}

/** Jour local (YYYY-MM-DD) d'un horodatage. */
export function localDay(timestamp: string): DateString {
  return toDateString(new Date(timestamp))
}

/** « Aujourd'hui », « Hier », « Il y a 3 jours », puis « 12 déc. ». */
export function formatRelativeDay(timestamp: string, today: DateString = todayString()): string {
  const day = localDay(timestamp)
  const ago = diffDays(day, today)
  if (ago <= 0) return m.dates.today
  if (ago === 1) return m.dates.yesterday
  if (ago < 7) return m.dates.daysAgo(ago)
  return formatDayMonth(day)
}

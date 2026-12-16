import { format } from 'date-fns'
import { fr as frLocale } from 'date-fns/locale'

import {
  diffDays,
  parseDateString,
  toDateString,
  todayString,
  type DateString,
} from '@/domain/followUp'
import { fr } from '@/i18n/fr'

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** « Jeu. 17 déc. » */
export function formatShortDate(date: DateString): string {
  return capitalize(format(parseDateString(date), 'EEE d MMM', { locale: frLocale }))
}

/** « 17 déc. » */
export function formatDayMonth(date: DateString): string {
  return format(parseDateString(date), 'd MMM', { locale: frLocale })
}

/** « 2 déc. 2026 » */
export function formatLongDate(date: DateString): string {
  return format(parseDateString(date), 'd MMM yyyy', { locale: frLocale })
}

/** « Mercredi 16 décembre 2026 » */
export function formatFullDate(date: DateString): string {
  return capitalize(format(parseDateString(date), 'EEEE d MMMM yyyy', { locale: frLocale }))
}

/** « 19:42 » */
export function formatTime(timestamp: string): string {
  return format(new Date(timestamp), 'HH:mm', { locale: frLocale })
}

/** Jour local (YYYY-MM-DD) d'un horodatage. */
export function localDay(timestamp: string): DateString {
  return toDateString(new Date(timestamp))
}

/** « Aujourd'hui », « Hier », « Il y a 3 jours », puis « 12 déc. ». */
export function formatRelativeDay(timestamp: string, today: DateString = todayString()): string {
  const day = localDay(timestamp)
  const ago = diffDays(day, today)
  if (ago <= 0) return fr.dates.today
  if (ago === 1) return fr.dates.yesterday
  if (ago < 7) return fr.dates.daysAgo(ago)
  return formatDayMonth(day)
}

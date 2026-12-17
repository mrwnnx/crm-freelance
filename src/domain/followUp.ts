/**
 * Dates de relance : chaînes « YYYY-MM-DD », comparées dans le fuseau local
 * de l'utilisateur. Les calculs passent par UTC pour éviter les surprises
 * des changements d'heure.
 */
export type DateString = string

export type Bucket = 'overdue' | 'today' | 'upcoming' | 'later' | 'none'

const DAY_MS = 86_400_000
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/

function toUtcMs(date: DateString): number {
  const match = DATE_RE.exec(date)
  if (!match) throw new Error(`Date invalide : ${date}`)
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

/** Date locale (fuseau de l'appareil) au format YYYY-MM-DD. */
export function toDateString(date: Date): DateString {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function todayString(now: Date = new Date()): DateString {
  return toDateString(now)
}

export function addDays(date: DateString, days: number): DateString {
  const d = new Date(toUtcMs(date) + days * DAY_MS)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

/** Nombre de jours de `from` à `to` (positif si `to` est après). */
export function diffDays(from: DateString, to: DateString): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / DAY_MS)
}

/** Date YYYY-MM-DD → objet Date à minuit local (pour l'affichage avec date-fns). */
export function parseDateString(date: DateString): Date {
  const ms = toUtcMs(date)
  const d = new Date(ms)
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
}

/**
 * overdue : date < today · today : date = today ·
 * upcoming : today < date ≤ today + 7 · later : > today + 7 · none : pas de date
 */
export function followUpBucket(nextActionDate: DateString | null, today: DateString): Bucket {
  if (!nextActionDate) return 'none'
  const diff = diffDays(today, nextActionDate)
  if (diff < 0) return 'overdue'
  if (diff === 0) return 'today'
  if (diff <= 7) return 'upcoming'
  return 'later'
}

/** « En retard de 3 jours » → 3. Zéro si la date n'est pas passée. */
export function daysOverdue(date: DateString, today: DateString): number {
  return Math.max(0, diffDays(date, today))
}

export function suggestNextDate(today: DateString, defaultDays: number): DateString {
  return addDays(today, defaultDays)
}

/** Ajoute des mois en gardant le jour (borné à la fin du mois : 31 jan. + 1 mois → 28/29 fév.). */
export function addMonths(date: DateString, months: number): DateString {
  const match = DATE_RE.exec(date)
  if (!match) throw new Error(`Date invalide : ${date}`)
  const total = Number(match[1]) * 12 + Number(match[2]) - 1 + months
  const year = Math.floor(total / 12)
  const month = total - year * 12
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const day = Math.min(Number(match[3]), lastDay)
  return `${year}-${pad(month + 1)}-${pad(day)}`
}

import { addDays, type DateString } from '@/domain/followUp'
import { texts } from '@/i18n'

export type NextChoice = 'tomorrow' | 'days' | 'week' | 'none'

/** Puces « Demain / Dans N jours / Dans 1 semaine / Pas de relance » (sans doublon de date). */
export function nextFollowUpOptions(today: DateString, followUpDays: number) {
  const t = texts.followUpDone
  const all: { value: NextChoice; label: string; date: string | null }[] = [
    { value: 'tomorrow', label: t.tomorrow, date: addDays(today, 1) },
    { value: 'days', label: t.inDays(followUpDays), date: addDays(today, followUpDays) },
    { value: 'week', label: t.inWeek, date: addDays(today, 7) },
    { value: 'none', label: t.noFollowUp, date: null },
  ]
  return all.filter((o, i) => o.date === null || all.findIndex((x) => x.date === o.date) === i)
}

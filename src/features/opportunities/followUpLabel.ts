import { daysOverdue, followUpBucket, type DateString } from '@/domain/followUp'
import { fr } from '@/i18n/fr'
import { formatDayMonth, formatShortDate, localDay } from '@/lib/format'
import type { StageKind } from '@/types/database'

export type Tone = 'danger' | 'warning' | 'neutral' | 'success'

type Input = {
  next_action_date: string | null
  next_action_note?: string | null
  won_at?: string | null
  lost_at?: string | null
}

/** Badge court (cartes kanban) : « En retard · 3 j », « Aujourd'hui », « Jeu. 17 déc. », « Pas de relance ». */
export function followUpBadge(opp: Input, today: DateString): { label: string; tone: Tone } {
  const bucket = followUpBucket(opp.next_action_date, today)
  if (!opp.next_action_date || bucket === 'none')
    return { label: fr.followUp.none, tone: 'neutral' }
  if (bucket === 'overdue') {
    return {
      label: fr.followUp.overdueShort(daysOverdue(opp.next_action_date, today)),
      tone: 'danger',
    }
  }
  if (bucket === 'today') return { label: fr.followUp.today, tone: 'warning' }
  return { label: formatShortDate(opp.next_action_date), tone: 'neutral' }
}

/** Ligne longue (fiche contact) : « Relance en retard de 3 jours · Rappeler pour le devis ». */
export function followUpSentence(
  opp: Input,
  stageKind: StageKind,
  today: DateString,
): { text: string; tone: Tone } | null {
  if (stageKind === 'won' && opp.won_at) {
    return { text: fr.followUp.wonOn(formatDayMonth(localDay(opp.won_at))), tone: 'neutral' }
  }
  if (stageKind === 'lost' && opp.lost_at) {
    return { text: fr.followUp.lostOn(formatDayMonth(localDay(opp.lost_at))), tone: 'neutral' }
  }
  if (!opp.next_action_date) return null
  const bucket = followUpBucket(opp.next_action_date, today)
  const base =
    bucket === 'overdue'
      ? fr.followUp.relaunchOverdue(daysOverdue(opp.next_action_date, today))
      : bucket === 'today'
        ? fr.followUp.relaunchToday
        : fr.followUp.relaunchOn(formatShortDate(opp.next_action_date))
  const text = opp.next_action_note ? `${base} · ${opp.next_action_note}` : base
  return {
    text,
    tone: bucket === 'overdue' ? 'danger' : bucket === 'today' ? 'warning' : 'neutral',
  }
}

export const toneText: Record<Tone, string> = {
  danger: 'text-danger',
  warning: 'text-warning',
  neutral: 'text-fg-secondary',
  success: 'text-success',
}

import {
  ArrowRightLeft,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  StickyNote,
  Video,
  type LucideIcon,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { diffDays, todayString } from '@/domain/followUp'
import { fr } from '@/i18n/fr'
import { formatLongDate, formatTime, localDay } from '@/lib/format'
import type { Activity, ActivityOutcome, ActivityType } from '@/types/database'

const icons: Record<ActivityType, LucideIcon> = {
  call: Phone,
  whatsapp: MessageCircle,
  email: Mail,
  meeting: Video,
  note: StickyNote,
  stage_change: ArrowRightLeft,
  created: Plus,
}

const outcomeTone: Record<ActivityOutcome, 'success' | 'warning' | 'danger'> = {
  interested: 'success',
  no_answer: 'warning',
  refused: 'danger',
}

function dayLabel(day: string, today: string) {
  const ago = diffDays(day, today)
  if (ago <= 0) return fr.dates.today
  if (ago === 1) return fr.dates.yesterday
  if (ago < 7) return fr.dates.daysAgo(ago)
  return formatLongDate(day)
}

/** Fil des échanges groupé par jour, le plus récent en haut. */
export function ActivityTimeline({
  activities,
  loading,
  opportunityTitles,
}: {
  activities: Activity[] | undefined
  loading?: boolean
  /** Sur la fiche contact : titre de l'opportunité liée, affiché sous l'échange. */
  opportunityTitles?: Map<string, string>
}) {
  if (loading || !activities) {
    return (
      <div className="flex flex-col gap-4" role="status" aria-label={fr.common.loading}>
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-3">
            <Skeleton className="size-8 rounded-full" />
            <div className="flex flex-1 flex-col gap-2 pt-1">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-3 w-56" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (activities.length === 0) {
    return <p className="text-small text-fg-secondary">{fr.activities.empty}</p>
  }

  const today = todayString()
  const groups = new Map<string, Activity[]>()
  for (const activity of activities) {
    const day = localDay(activity.occurred_at)
    groups.set(day, [...(groups.get(day) ?? []), activity])
  }

  return (
    <div className="flex flex-col gap-5">
      {[...groups].map(([day, items]) => (
        <section key={day} aria-label={dayLabel(day, today)}>
          <h3 className="mb-2 text-small text-fg-secondary">{dayLabel(day, today)}</h3>
          <ol className="flex flex-col gap-3">
            {items.map((activity) => {
              const Icon = icons[activity.type]
              const oppTitle = activity.opportunity_id
                ? opportunityTitles?.get(activity.opportunity_id)
                : undefined
              return (
                <li key={activity.id} className="flex gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-fg-secondary">
                    <Icon className="size-4" strokeWidth={1.75} aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-body-strong text-fg">
                        {fr.activities.types[activity.type]}
                      </span>
                      {activity.outcome && (
                        <Badge tone={outcomeTone[activity.outcome]}>
                          {fr.activities.outcomes[activity.outcome]}
                        </Badge>
                      )}
                      <time
                        dateTime={activity.occurred_at}
                        className="ml-auto shrink-0 text-small text-fg-secondary"
                      >
                        {formatTime(activity.occurred_at)}
                      </time>
                    </div>
                    {activity.note && (
                      <p className="text-small break-words whitespace-pre-line text-fg-secondary">
                        {activity.note}
                      </p>
                    )}
                    {oppTitle && <p className="text-small text-fg-secondary">{oppTitle}</p>}
                  </div>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
    </div>
  )
}

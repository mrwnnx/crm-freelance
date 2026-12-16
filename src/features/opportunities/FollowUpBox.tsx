import { Clock, Mail, MessageCircle } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import type { OpportunityWithContact } from '@/data/opportunities'
import { daysOverdue, followUpBucket, todayString } from '@/domain/followUp'
import { whatsappUrl } from '@/domain/phone'
import { usePreferences } from '@/features/settings/hooks'
import { fr } from '@/i18n/fr'
import { formatDayMonth } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { StageKind } from '@/types/database'

const t = fr.opportunities.detail

/** Encadré « Relance prévue le … » de la fiche opportunité (rouge si en retard). */
export function FollowUpBox({
  opportunity,
  stageKind,
  actions,
}: {
  opportunity: OpportunityWithContact
  stageKind: StageKind
  /** Boutons supplémentaires (Fait, Reporter). */
  actions?: ReactNode
}) {
  const { countryCode } = usePreferences()
  const date = opportunity.next_action_date

  if (stageKind !== 'open' || !date) {
    return (
      <div className="rounded-lg border border-border bg-muted p-4 text-small text-fg-secondary">
        {stageKind !== 'open' ? t.closedFollowUp : t.noFollowUp}
      </div>
    )
  }

  const today = todayString()
  const bucket = followUpBucket(date, today)
  const heading =
    bucket === 'overdue'
      ? t.followUpOverdue(formatDayMonth(date), daysOverdue(date, today))
      : bucket === 'today'
        ? t.followUpToday
        : t.followUpPlanned(formatDayMonth(date))
  const phone = opportunity.contact?.phone
  const email = opportunity.contact?.email
  const wa = phone ? whatsappUrl(phone, countryCode) : null

  return (
    <section
      aria-label={heading}
      className={cn(
        'rounded-lg border p-4',
        bucket === 'overdue'
          ? 'border-danger/40 bg-danger-soft'
          : bucket === 'today'
            ? 'border-warning/40 bg-warning-soft'
            : 'border-border bg-surface',
      )}
    >
      <p
        className={cn(
          'flex items-center gap-2 text-body-strong',
          bucket === 'overdue' ? 'text-danger' : bucket === 'today' ? 'text-warning' : 'text-fg',
        )}
      >
        <Clock className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
        {heading}
      </p>
      {opportunity.next_action_note && (
        <p className="mt-2 text-body text-fg">« {opportunity.next_action_note} »</p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {wa ? (
          <Button asChild size="sm">
            <a href={wa} target="_blank" rel="noreferrer">
              <MessageCircle strokeWidth={1.75} aria-hidden />
              {fr.contacts.detail.whatsapp}
            </a>
          </Button>
        ) : (
          <Button size="sm" disabled>
            <MessageCircle strokeWidth={1.75} aria-hidden />
            {fr.contacts.detail.whatsapp}
          </Button>
        )}
        {email ? (
          <Button asChild size="sm" variant="secondary">
            <a href={`mailto:${email}`}>
              <Mail strokeWidth={1.75} aria-hidden />
              {fr.contacts.detail.email}
            </a>
          </Button>
        ) : (
          <Button size="sm" variant="secondary" disabled>
            <Mail strokeWidth={1.75} aria-hidden />
            {fr.contacts.detail.email}
          </Button>
        )}
        {actions}
      </div>
    </section>
  )
}

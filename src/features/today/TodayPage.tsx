import { Check, Clock, Columns3, Mail, MessageCircle, PartyPopper, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'

import { Avatar } from '@/components/Avatar'
import { ErrorState } from '@/components/ErrorState'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { OpportunityWithContact } from '@/data/opportunities'
import { daysOverdue, todayString, type DateString } from '@/domain/followUp'
import { formatMoney } from '@/domain/money'
import { whatsappUrl } from '@/domain/phone'
import { groupFollowUps, pipelineSummary } from '@/domain/today'
import { ContactFormDialog } from '@/features/contacts/ContactFormDialog'
import { GoalCard } from '@/features/dashboard/GoalCard'
import { useGoal } from '@/features/dashboard/hooks'
import { useOpportunities } from '@/features/opportunities/hooks'
import { OpportunityFormDialog } from '@/features/opportunities/OpportunityFormDialog'
import { useStages } from '@/features/pipeline/hooks'
import { usePreferences } from '@/features/settings/hooks'
import { useIsDesktop } from '@/hooks/useMediaQuery'
import { fr } from '@/i18n/fr'
import { formatFullDate, formatShortDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Stage, TemplateChannel } from '@/types/database'

import { SendMessageDialog, type MessageTarget } from '@/features/messages/SendMessageDialog'

import { FollowUpDoneDialog } from './FollowUpDoneDialog'
import { PostponeMenu } from './PostponeMenu'

const t = fr.today
type SectionKey = 'overdue' | 'today' | 'upcoming'

const sectionStyle: Record<
  SectionKey,
  { bar: string; text: string; badge: 'danger' | 'warning' | 'neutral' }
> = {
  overdue: { bar: 'bg-danger', text: 'text-danger', badge: 'danger' },
  today: { bar: 'bg-warning', text: 'text-warning', badge: 'warning' },
  upcoming: { bar: 'bg-border-strong', text: 'text-fg-secondary', badge: 'neutral' },
}

export function TodayPage() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const prefs = usePreferences()
  const goal = useGoal()
  const stages = useStages()
  const opportunities = useOpportunities()
  const [completing, setCompleting] = useState<OpportunityWithContact | null>(null)
  const [messaging, setMessaging] = useState<MessageTarget | null>(null)
  const [creating, setCreating] = useState<'contact' | 'opportunity' | null>(null)

  const today = todayString()
  const groups = useMemo(
    () => groupFollowUps(opportunities.data ?? [], stages.data ?? [], today),
    [opportunities.data, stages.data, today],
  )
  const lostStageIds = useMemo(
    () => new Set((stages.data ?? []).filter((s) => s.kind === 'lost').map((s) => s.id)),
    [stages.data],
  )
  const total = groups.overdue.length + groups.today.length + groups.upcoming.length

  const subtitle = isDesktop
    ? `${formatFullDate(today)} · ${t.summary(groups.overdue.length, groups.today.length)}`
    : `${formatShortDate(today)} · ${t.mobileSummary(total)}`

  let content
  if (stages.isError || opportunities.isError) {
    content = (
      <ErrorState
        error={stages.error ?? opportunities.error}
        onRetry={() => {
          void stages.refetch()
          void opportunities.refetch()
        }}
      />
    )
  } else if (stages.isPending || opportunities.isPending) {
    content = <TodaySkeleton />
  } else {
    const nothingUrgent = groups.overdue.length === 0 && groups.today.length === 0
    content = (
      <div className="flex flex-col gap-6">
        {nothingUrgent && (
          <EmptyState
            icon={PartyPopper}
            title={t.empty.title}
            description={t.empty.description}
            className="rounded-lg border border-border py-10"
            action={
              <>
                <Button onClick={() => setCreating('contact')}>
                  <Plus strokeWidth={2} aria-hidden />
                  {t.empty.action}
                </Button>
                <Link
                  to="/pipeline"
                  className="rounded-sm text-small text-fg-secondary underline underline-offset-2 hover:text-fg"
                >
                  {t.empty.pipeline}
                </Link>
              </>
            }
          />
        )}
        {(['overdue', 'today', 'upcoming'] as const).map((key) =>
          groups[key].length > 0 ? (
            <FollowUpSection
              key={key}
              sectionKey={key}
              items={groups[key]}
              today={today}
              countryCode={prefs.countryCode}
              lostStageIds={lostStageIds}
              onDone={setCompleting}
              onMessage={(opp, channel) =>
                opp.contact && setMessaging({ channel, contact: opp.contact, opportunity: opp })
              }
            />
          ) : null,
        )}
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title={t.greeting(prefs.firstName)}
        subtitle={subtitle}
        actions={
          <div className="hidden items-center gap-2 md:flex">
            <Button asChild variant="secondary">
              <Link to="/pipeline">
                <Columns3 strokeWidth={1.75} aria-hidden />
                {t.pipelineButton}
              </Link>
            </Button>
            <Button onClick={() => setCreating('opportunity')}>
              <Plus strokeWidth={2} aria-hidden />
              {fr.opportunities.newOpportunity}
            </Button>
          </div>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">{content}</div>
        <div className="hidden flex-col gap-4 self-start lg:flex">
          {goal.progress && (
            <GoalCard
              compact
              progress={goal.progress}
              currency={goal.currency}
              workingDays={goal.workingDays}
            />
          )}
          {stages.data && opportunities.data && (
            <PipelineSummaryCard
              stages={stages.data}
              opportunities={opportunities.data}
              currency={prefs.currency}
            />
          )}
        </div>
      </div>

      <SendMessageDialog target={messaging} onClose={() => setMessaging(null)} />
      <FollowUpDoneDialog
        opportunity={completing}
        onOpenChange={(open) => !open && setCompleting(null)}
      />
      <ContactFormDialog
        open={creating === 'contact'}
        onOpenChange={(open) => setCreating(open ? 'contact' : null)}
        onSaved={(c) => navigate(`/contacts/${c.id}`)}
      />
      <OpportunityFormDialog
        open={creating === 'opportunity'}
        onOpenChange={(open) => setCreating(open ? 'opportunity' : null)}
      />
    </>
  )
}

function FollowUpSection({
  sectionKey,
  items,
  today,
  countryCode,
  onDone,
  onMessage,
  lostStageIds,
}: {
  sectionKey: SectionKey
  items: OpportunityWithContact[]
  today: DateString
  countryCode: string
  lostStageIds: Set<string>
  onDone: (opp: OpportunityWithContact) => void
  onMessage: (opp: OpportunityWithContact, channel: TemplateChannel) => void
}) {
  const style = sectionStyle[sectionKey]
  const headingId = `section-${sectionKey}`
  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} className="mb-3 flex items-center gap-2 text-title-2 text-fg">
        {t.sections[sectionKey]}
        <Badge tone={style.badge}>{items.length}</Badge>
      </h2>
      <ul className="flex flex-col gap-3 md:gap-0 md:divide-y md:divide-border md:overflow-hidden md:rounded-lg md:border md:border-border">
        {items.map((opp) => (
          <FollowUpRow
            key={opp.id}
            opportunity={opp}
            sectionKey={sectionKey}
            today={today}
            countryCode={countryCode}
            lost={lostStageIds.has(opp.stage_id)}
            onDone={() => onDone(opp)}
            onMessage={(channel) => onMessage(opp, channel)}
          />
        ))}
      </ul>
    </section>
  )
}

function dueLabel(opp: OpportunityWithContact, key: SectionKey, today: DateString, short: boolean) {
  const date = String(opp.next_action_date)
  if (key === 'overdue') {
    const n = daysOverdue(date, today)
    return short ? fr.followUp.overdueCompact(n) : fr.followUp.overdueDays(n)
  }
  if (key === 'today') return fr.followUp.today
  return formatShortDate(date)
}

function FollowUpRow({
  opportunity,
  sectionKey,
  today,
  countryCode,
  onDone,
  onMessage,
  lost,
}: {
  opportunity: OpportunityWithContact
  sectionKey: SectionKey
  today: DateString
  countryCode: string
  lost: boolean
  onDone: () => void
  onMessage: (channel: TemplateChannel) => void
}) {
  const style = sectionStyle[sectionKey]
  const contact = opportunity.contact
  const name = contact?.name ?? opportunity.title
  const wa = contact?.phone ? whatsappUrl(contact.phone, countryCode) : null
  const canEmail = Boolean(contact?.email)
  const subtitle = [
    lost ? fr.lost.toRecontact : null,
    opportunity.title,
    opportunity.next_action_note,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <li className="relative flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 md:flex-row md:items-center md:rounded-none md:border-0 md:py-3 md:pr-3 md:pl-5">
      <span
        aria-hidden
        className={cn(
          'absolute top-2 bottom-2 left-0 hidden w-[3px] rounded-r-sm md:block',
          style.bar,
        )}
      />
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar name={name} />
        <div className="min-w-0">
          <Link
            to={`/opportunites/${opportunity.id}`}
            className="block truncate rounded-sm text-body-strong text-fg hover:underline"
          >
            {name}
          </Link>
          <p className="truncate text-small text-fg-secondary">{subtitle}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className={cn('mr-auto text-small whitespace-nowrap md:mr-2', style.text)}>
          <span className="md:hidden">{dueLabel(opportunity, sectionKey, today, true)}</span>
          <span className="hidden md:inline">
            {dueLabel(opportunity, sectionKey, today, false)}
          </span>
        </span>
        <IconAction
          onClick={wa ? () => onMessage('whatsapp') : null}
          label={t.row.whatsapp(name)}
          icon={MessageCircle}
        />
        <IconAction
          onClick={canEmail ? () => onMessage('email') : null}
          label={t.row.email(name)}
          icon={Mail}
        />
        <Button variant="secondary" size="sm" onClick={onDone}>
          <Check strokeWidth={2} aria-hidden />
          {t.row.done}
          <span className="sr-only"> : {opportunity.title}</span>
        </Button>
        <PostponeMenu
          opportunityId={opportunity.id}
          title={opportunity.title}
          trigger={
            <Button variant="ghost" size="sm">
              <Clock strokeWidth={1.75} aria-hidden />
              <span className="max-md:sr-only">{t.row.postpone}</span>
              <span className="sr-only"> : {opportunity.title}</span>
            </Button>
          }
        />
      </div>
    </li>
  )
}

function IconAction({
  onClick,
  label,
  icon: Icon,
}: {
  onClick: (() => void) | null
  label: string
  icon: typeof Mail
}) {
  if (!onClick) {
    return (
      <Button variant="secondary" size="icon" disabled aria-label={label} className="size-7">
        <Icon strokeWidth={1.75} aria-hidden />
      </Button>
    )
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="secondary"
          size="icon"
          className="size-7"
          aria-label={label}
          onClick={onClick}
        >
          <Icon strokeWidth={1.75} aria-hidden />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

function PipelineSummaryCard({
  stages,
  opportunities,
  currency,
}: {
  stages: Stage[]
  opportunities: OpportunityWithContact[]
  currency: string
}) {
  const summary = pipelineSummary(stages, opportunities, currency)
  return (
    <aside
      aria-labelledby="pipeline-summary"
      className="rounded-lg border border-border bg-surface p-5"
    >
      <h2 id="pipeline-summary" className="mb-3 text-title-2 text-fg">
        {t.pipelineSummary}
      </h2>
      <dl className="flex flex-col gap-2.5">
        {summary.stages.map(({ stage, count, total }) => (
          <div key={stage.id} className="flex items-center gap-2">
            <dt className="flex flex-1 items-center gap-2 text-body text-fg">
              {stage.name}
              <Badge>{count}</Badge>
            </dt>
            <dd className="text-body-strong text-fg">{formatMoney(total, currency)}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
        <span className="text-small text-fg-secondary" title={t.weightedHelp}>
          {t.weighted}
        </span>
        <span className="text-body-strong text-fg">{formatMoney(summary.weighted, currency)}</span>
      </div>
    </aside>
  )
}

function TodaySkeleton() {
  return (
    <div className="flex flex-col gap-3" role="status" aria-label={fr.common.loading}>
      <Skeleton className="h-5 w-32" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-3 rounded-lg border border-border p-4">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3 w-40" />
            <Skeleton className="h-3 w-64" />
          </div>
        </div>
      ))}
    </div>
  )
}

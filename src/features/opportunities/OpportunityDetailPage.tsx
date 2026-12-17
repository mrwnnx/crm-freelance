import {
  Briefcase,
  Check,
  ChevronLeft,
  Clock,
  ExternalLink,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'

import { Card } from '@/components/Card'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { Field } from '@/components/Field'
import { Spinner } from '@/components/Spinner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/select'
import type { OpportunityPatch, OpportunityWithContact } from '@/data/opportunities'
import { daysOverdue, followUpBucket, todayString } from '@/domain/followUp'
import { CURRENCIES } from '@/domain/money'
import { clampProbability, manualProbability, resetProbability } from '@/domain/probability'
import { ActivityTimeline } from '@/features/activities/ActivityTimeline'
import { AddActivityDialog } from '@/features/activities/AddActivityDialog'
import { useStages } from '@/features/pipeline/hooks'
import { SendMessageDialog } from '@/features/messages/SendMessageDialog'
import { FollowUpDoneDialog } from '@/features/today/FollowUpDoneDialog'
import { PostponeMenu } from '@/features/today/PostponeMenu'
import { texts } from '@/i18n'
import { minorToInput, parseAmount } from '@/lib/format'
import { errorMessage } from '@/lib/errors'
import type { Stage, TemplateChannel } from '@/types/database'

import { FollowUpBox } from './FollowUpBox'
import {
  useDeleteOpportunity,
  useOpportunity,
  useOpportunityActivities,
  useUpdateOpportunity,
} from './hooks'
import { StageSelect } from './stageChange'
import { useStageChanger } from './useStageChanger'

const t = texts.opportunities.detail

export function OpportunityDetailPage() {
  const { id = '' } = useParams()
  const opportunity = useOpportunity(id)
  const stages = useStages()

  if (opportunity.isPending || stages.isPending) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    )
  }
  if (opportunity.isError || stages.isError) {
    return (
      <ErrorState
        error={opportunity.error ?? stages.error}
        onRetry={() => {
          void opportunity.refetch()
          void stages.refetch()
        }}
      />
    )
  }
  if (!opportunity.data) {
    return (
      <>
        <BackLink />
        <h1 className="sr-only">{texts.pages.opportunityDetail.title}</h1>
        <EmptyState icon={Briefcase} title={t.notFound} />
      </>
    )
  }
  return <OpportunityDetail opportunity={opportunity.data} stages={stages.data} />
}

function BackLink() {
  return (
    <Link
      to="/pipeline"
      className="mb-4 inline-flex items-center gap-1 rounded-sm text-small text-fg-secondary hover:text-fg"
    >
      <ChevronLeft className="size-4 rtl:-scale-x-100" strokeWidth={1.75} aria-hidden />
      {t.back}
    </Link>
  )
}

function OpportunityDetail({
  opportunity,
  stages,
}: {
  opportunity: OpportunityWithContact
  stages: Stage[]
}) {
  const navigate = useNavigate()
  const activities = useOpportunityActivities(opportunity.id)
  const changer = useStageChanger(stages)
  const remove = useDeleteOpportunity()
  const [renaming, setRenaming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [addingActivity, setAddingActivity] = useState(false)
  const [completing, setCompleting] = useState(false)
  const [messaging, setMessaging] = useState<TemplateChannel | null>(null)

  const stage = stages.find((s) => s.id === opportunity.stage_id)
  const kind = stage?.kind ?? 'open'
  const wonStage = stages.find((s) => s.kind === 'won')
  const today = todayString()
  const bucket = followUpBucket(opportunity.next_action_date, today)
  const contact = opportunity.contact

  return (
    <>
      <BackLink />
      <header className="mb-6 flex flex-col gap-4 md:flex-row md:items-start">
        <div className="min-w-0 flex-1">
          {renaming ? (
            <RenameField opportunity={opportunity} onDone={() => setRenaming(false)} />
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-title-1 break-words text-fg">{opportunity.title}</h1>
              {bucket === 'overdue' && opportunity.next_action_date && kind === 'open' && (
                <Badge tone="danger">
                  {texts.followUp.relaunchOverdueShort(
                    daysOverdue(opportunity.next_action_date, today),
                  )}
                </Badge>
              )}
              {bucket === 'today' && kind === 'open' && (
                <Badge tone="warning">{texts.followUp.relaunchToday}</Badge>
              )}
              {kind === 'lost' && (
                <Badge>
                  {texts.lost.badge(
                    opportunity.lost_reason ? texts.lostReasons[opportunity.lost_reason] : null,
                  )}
                </Badge>
              )}
            </div>
          )}
          {contact && (
            <Link
              to={`/contacts/${contact.id}`}
              aria-label={t.openContact(contact.name)}
              className="mt-1 inline-flex items-center gap-1.5 rounded-sm text-small text-fg-secondary hover:text-fg"
            >
              {[contact.name, contact.company].filter(Boolean).join(' · ')}
              <ExternalLink className="size-3.5" strokeWidth={1.75} aria-hidden />
            </Link>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StageSelect
            stages={stages}
            opportunity={opportunity}
            onSelect={(s) => changer.requestMove(opportunity, s.id)}
          />
          {wonStage && kind !== 'won' && (
            <Button
              variant="secondary"
              onClick={() => changer.requestMove(opportunity, wonStage.id)}
            >
              <Check strokeWidth={2} aria-hidden />
              {t.markWon}
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary" size="icon" aria-label={t.more}>
                <MoreHorizontal className="size-[18px]" strokeWidth={1.75} aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setRenaming(true)}>
                <Pencil aria-hidden />
                {t.rename}
              </DropdownMenuItem>
              <DropdownMenuItem variant="danger" onSelect={() => setDeleting(true)}>
                <Trash2 aria-hidden />
                {t.delete}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <FollowUpBox
            opportunity={opportunity}
            stageKind={kind}
            onMessage={setMessaging}
            actions={
              <>
                <Button size="sm" variant="secondary" onClick={() => setCompleting(true)}>
                  <Check strokeWidth={2} aria-hidden />
                  {texts.today.row.done}
                </Button>
                <PostponeMenu
                  opportunityId={opportunity.id}
                  title={opportunity.title}
                  trigger={
                    <Button size="sm" variant="ghost">
                      <Clock strokeWidth={1.75} aria-hidden />
                      {texts.today.row.postpone}
                    </Button>
                  }
                />
              </>
            }
          />
          <DetailsCard opportunity={opportunity} stage={stage} />
        </div>
        <Card
          title={t.history}
          className="self-start"
          action={
            <Button variant="secondary" size="sm" onClick={() => setAddingActivity(true)}>
              <Plus strokeWidth={2} aria-hidden />
              {texts.addActivity.button}
            </Button>
          }
        >
          <ActivityTimeline activities={activities.data} loading={activities.isPending} />
        </Card>
      </div>

      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={texts.opportunities.delete.title(opportunity.title)}
        description={texts.opportunities.delete.description}
        confirmLabel={texts.opportunities.delete.confirm}
        pending={remove.isPending}
        onConfirm={() =>
          remove.mutate(opportunity.id, {
            onSuccess: () => {
              toast(texts.opportunities.delete.done)
              setDeleting(false)
              navigate('/pipeline', { replace: true })
            },
            onError: (err) => toast.error(errorMessage(err)),
          })
        }
      />
      {changer.dialog}
      <SendMessageDialog
        target={
          messaging && opportunity.contact
            ? { channel: messaging, contact: opportunity.contact, opportunity }
            : null
        }
        onClose={() => setMessaging(null)}
      />
      <FollowUpDoneDialog
        opportunity={completing ? opportunity : null}
        onOpenChange={setCompleting}
      />
      <AddActivityDialog
        open={addingActivity}
        onOpenChange={setAddingActivity}
        contactId={opportunity.contact_id}
        opportunityId={opportunity.id}
      />
    </>
  )
}

function RenameField({
  opportunity,
  onDone,
}: {
  opportunity: OpportunityWithContact
  onDone: () => void
}) {
  const update = useUpdateOpportunity(opportunity.id)
  const [value, setValue] = useState(opportunity.title)
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => ref.current?.select(), [])

  const save = () => {
    const title = value.trim()
    if (!title || title === opportunity.title) return onDone()
    update.mutate(
      { title: title.slice(0, 120) },
      { onSuccess: onDone, onError: (err) => toast.error(errorMessage(err)) },
    )
  }
  return (
    <Input
      ref={ref}
      aria-label={t.renameLabel}
      value={value}
      maxLength={120}
      onChange={(e) => setValue(e.target.value)}
      onBlur={save}
      onKeyDown={(e) => {
        if (e.key === 'Enter') save()
        if (e.key === 'Escape') onDone()
      }}
      className="h-10 text-title-1"
    />
  )
}

/** État local d'un champ, resynchronisé quand la valeur du serveur change. */
function useSyncedState<T>(server: T) {
  const [value, setValue] = useState(server)
  const [previous, setPrevious] = useState(server)
  if (server !== previous) {
    setPrevious(server)
    setValue(server)
  }
  return [value, setValue] as const
}

function DetailsCard({
  opportunity,
  stage,
}: {
  opportunity: OpportunityWithContact
  stage: Stage | undefined
}) {
  const update = useUpdateOpportunity(opportunity.id)
  const [savedAt, setSavedAt] = useState<number | null>(null)
  useEffect(() => {
    if (savedAt === null) return
    const timer = setTimeout(() => setSavedAt(null), 2000)
    return () => clearTimeout(timer)
  }, [savedAt])

  const save = (patch: OpportunityPatch) =>
    update.mutate(patch, {
      onSuccess: () => setSavedAt(Date.now()),
      onError: (err) => toast.error(errorMessage(err)),
    })

  const currency = opportunity.currency
  const [amount, setAmount] = useSyncedState(minorToInput(opportunity.amount_minor, currency))
  const [amountError, setAmountError] = useState<string>()
  const [probability, setProbability] = useSyncedState(String(opportunity.probability))
  const [probabilityError, setProbabilityError] = useState<string>()
  const [note, setNote] = useSyncedState(opportunity.next_action_note ?? '')
  const isOpen = (stage?.kind ?? 'open') === 'open'

  const saveAmount = () => {
    const minor = amount.trim() === '' ? 0 : parseAmount(amount, currency)
    if (minor === null) return setAmountError(texts.opportunities.form.amountInvalid)
    setAmountError(undefined)
    if (minor !== opportunity.amount_minor) save({ amount_minor: minor })
  }

  const saveProbability = () => {
    const value = Number(probability.replace('%', '').trim())
    if (probability.trim() === '' || !Number.isFinite(value) || value < 0 || value > 100) {
      return setProbabilityError(t.probabilityInvalid)
    }
    setProbabilityError(undefined)
    if (clampProbability(value) !== opportunity.probability) save(manualProbability(value))
  }

  return (
    <Card
      title={t.details}
      action={
        savedAt !== null ? (
          <span role="status" className="flex items-center gap-1 text-small text-success">
            <Check className="size-3.5" strokeWidth={2} aria-hidden />
            {t.saved}
          </span>
        ) : null
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Field label={texts.opportunities.form.amount} error={amountError}>
          {(p) => (
            <Input
              {...p}
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              onBlur={saveAmount}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            />
          )}
        </Field>
        <Field label={texts.opportunities.form.currency}>
          {(p) => (
            <NativeSelect
              {...p}
              value={currency}
              onChange={(e) => {
                const next = e.target.value
                // Garde le même montant affiché (2 400 DT → 2 400 €).
                const minor = parseAmount(minorToInput(opportunity.amount_minor, currency), next)
                save({ currency: next, amount_minor: minor ?? 0 })
              }}
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {texts.currencies[c]}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field
          label={t.probability}
          error={probabilityError}
          help={
            opportunity.probability_overridden && stage?.kind === 'open' ? (
              <>
                {t.probabilityManual} ·{' '}
                <button
                  type="button"
                  className="cursor-pointer rounded-sm text-fg underline underline-offset-2"
                  onClick={() => save(resetProbability(stage))}
                >
                  {t.probabilityReset}
                </button>
              </>
            ) : (
              t.probabilityAuto
            )
          }
        >
          {(p) => (
            <ProbabilityInput
              {...p}
              value={probability}
              onChange={setProbability}
              onCommit={saveProbability}
            />
          )}
        </Field>
        <Field label={texts.opportunities.form.expectedClose}>
          {(p) => (
            <Input
              {...p}
              type="date"
              value={opportunity.expected_close_date ?? ''}
              onChange={(e) => save({ expected_close_date: e.target.value || null })}
            />
          )}
        </Field>
        {isOpen && (
          <>
            <Field label={texts.opportunities.form.nextAction}>
              {(p) => (
                <Input
                  {...p}
                  type="date"
                  value={opportunity.next_action_date ?? ''}
                  onChange={(e) => save({ next_action_date: e.target.value || null })}
                />
              )}
            </Field>
            <Field label={texts.opportunities.form.nextActionNote}>
              {(p) => (
                <Input
                  {...p}
                  value={note}
                  placeholder={texts.opportunities.form.nextActionNotePlaceholder}
                  maxLength={500}
                  onChange={(e) => setNote(e.target.value)}
                  onBlur={() => {
                    const next = note.trim() || null
                    if (next !== opportunity.next_action_note) save({ next_action_note: next })
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                />
              )}
            </Field>
          </>
        )}
      </div>
    </Card>
  )
}

function ProbabilityInput({
  value,
  onChange,
  onCommit,
  ...props
}: {
  id: string
  value: string
  onChange: (value: string) => void
  onCommit: () => void
  'aria-invalid'?: true
  'aria-describedby'?: string
}): ReactNode {
  return (
    <div className="relative">
      <Input
        {...props}
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onCommit}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        className="pe-8"
      />
      <span
        className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-body text-fg-secondary"
        aria-hidden
      >
        %
      </span>
    </div>
  )
}

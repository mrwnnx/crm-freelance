import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Mail,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Sparkles,
  Trash2,
  UserX,
} from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'

import { Avatar } from '@/components/Avatar'
import { Card } from '@/components/Card'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { Spinner } from '@/components/Spinner'
import { StatusBadge } from '@/components/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { contactStatus } from '@/domain/contactStatus'
import { todayString } from '@/domain/followUp'
import { telUrl, whatsappUrl } from '@/domain/phone'
import { ActivityTimeline } from '@/features/activities/ActivityTimeline'
import { AddActivityDialog } from '@/features/activities/AddActivityDialog'
import { SendMessageDialog } from '@/features/messages/SendMessageDialog'
import { followUpSentence, toneText } from '@/features/opportunities/followUpLabel'
import { OpportunityFormDialog } from '@/features/opportunities/OpportunityFormDialog'
import { useStages } from '@/features/pipeline/hooks'
import { usePreferences } from '@/features/settings/hooks'
import { texts } from '@/i18n'
import { errorMessage } from '@/lib/errors'
import { formatLongDate, formatMoney, localDay } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Contact, Opportunity, Stage, TemplateChannel } from '@/types/database'

import { ContactFormDialog } from './ContactFormDialog'
import {
  useContact,
  useContactActivities,
  useContactDependencies,
  useContactOpportunities,
  useDeleteContact,
} from './hooks'

const t = texts.contacts.detail

export function ContactDetailPage() {
  const { id = '' } = useParams()
  const contact = useContact(id)

  if (contact.isPending) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    )
  }
  if (contact.isError) {
    return <ErrorState error={contact.error} onRetry={() => void contact.refetch()} />
  }
  if (!contact.data) {
    return (
      <>
        <BackLink />
        <h1 className="sr-only">{texts.pages.contactDetail.title}</h1>
        <EmptyState icon={UserX} title={t.notFound} />
      </>
    )
  }
  return <ContactDetail contact={contact.data} />
}

function BackLink() {
  return (
    <Link
      to="/contacts"
      className="mb-4 inline-flex items-center gap-1 rounded-sm text-small text-fg-secondary hover:text-fg"
    >
      <ChevronLeft className="size-4 rtl:-scale-x-100" strokeWidth={1.75} aria-hidden />
      {t.back}
    </Link>
  )
}

function ContactDetail({ contact }: { contact: Contact }) {
  const navigate = useNavigate()
  const { countryCode } = usePreferences()
  const stages = useStages()
  const opportunities = useContactOpportunities(contact.id)
  const activities = useContactActivities(contact.id)
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [creatingOpp, setCreatingOpp] = useState(false)
  const [addingActivity, setAddingActivity] = useState(false)

  const stageById = useMemo(() => new Map((stages.data ?? []).map((s) => [s.id, s])), [stages.data])
  const status = contactStatus(
    (opportunities.data ?? []).map((o) => stageById.get(o.stage_id)?.kind ?? 'open'),
  )
  const oppTitles = useMemo(
    () => new Map((opportunities.data ?? []).map((o) => [o.id, o.title])),
    [opportunities.data],
  )

  const wa = contact.phone ? whatsappUrl(contact.phone, countryCode) : null
  const tel = contact.phone ? telUrl(contact.phone, countryCode) : null
  const [messaging, setMessaging] = useState<TemplateChannel | null>(null)
  const message = (channel: TemplateChannel) => () => setMessaging(channel)
  const subtitle = [
    contact.company,
    t.sourceLabel(texts.sources[contact.source]),
    texts.dates.addedOn(formatLongDate(localDay(contact.created_at))),
  ]
    .filter(Boolean)
    .join(' · ')

  const actions = [
    {
      href: null,
      onClick: wa ? message('whatsapp') : null,
      label: t.whatsapp,
      icon: MessageCircle,
    },
    { href: null, onClick: contact.email ? message('email') : null, label: t.email, icon: Mail },
    { href: tel, onClick: null, label: t.call, icon: Phone },
  ]

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <BackLink />
        {/* Mobile : modifier + menu en haut à droite */}
        <div className="flex gap-1 md:hidden">
          <Button variant="ghost" size="icon" aria-label={t.edit} onClick={() => setEditing(true)}>
            <Pencil className="size-[18px]" strokeWidth={1.75} aria-hidden />
          </Button>
          <MoreMenu onDelete={() => setDeleting(true)} />
        </div>
      </div>

      <header className="mb-6 flex flex-col items-center gap-3 text-center md:flex-row md:items-center md:text-start">
        <Avatar name={contact.name} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-col items-center gap-1 md:flex-row md:gap-2">
            <h1 className="text-title-1 text-fg">{contact.name}</h1>
            <StatusBadge status={status} />
          </div>
          <p className="mt-0.5 text-small text-fg-secondary">{subtitle}</p>
        </div>
        <div className="hidden items-center gap-2 md:flex">
          {actions.map(({ href, onClick, label, icon: Icon }) => (
            <ContactAction key={label} href={href} onClick={onClick} label={label}>
              <Icon strokeWidth={1.75} aria-hidden />
              {label}
            </ContactAction>
          ))}
          <Button
            variant="secondary"
            size="icon"
            aria-label={t.edit}
            onClick={() => setEditing(true)}
          >
            <Pencil strokeWidth={1.75} aria-hidden />
          </Button>
          <MoreMenu onDelete={() => setDeleting(true)} bordered />
        </div>
      </header>

      {/* Mobile : 3 grands boutons */}
      <div className="mb-4 grid grid-cols-3 gap-2 md:hidden">
        {actions.map(({ href, onClick, label, icon: Icon }) => (
          <ContactAction
            key={label}
            href={href}
            onClick={onClick}
            label={label}
            className="h-auto flex-col gap-1.5 py-3"
          >
            <Icon className="size-5" strokeWidth={1.75} aria-hidden />
            {label}
          </ContactAction>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)]">
        <div className="flex flex-col gap-4 max-md:order-2">
          <Card title={t.details}>
            <dl className="flex flex-col gap-3">
              <DetailRow icon={Phone} label={t.phone} value={contact.phone} />
              <DetailRow icon={Mail} label={texts.contacts.form.email} value={contact.email} />
              <DetailRow icon={Building2} label={t.company} value={contact.company} />
              <DetailRow icon={Sparkles} label={t.source} value={texts.sources[contact.source]} />
            </dl>
          </Card>
          <Card title={t.notes}>
            <p
              className={cn(
                'text-body whitespace-pre-line',
                contact.notes ? 'text-fg' : 'text-fg-secondary',
              )}
            >
              {contact.notes ?? t.noNotes}
            </p>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card
            title={t.opportunities}
            action={
              <Button variant="secondary" size="sm" onClick={() => setCreatingOpp(true)}>
                <Plus strokeWidth={2} aria-hidden />
                {t.newOpportunity}
              </Button>
            }
          >
            <OpportunityList
              opportunities={opportunities.data}
              stageById={stageById}
              loading={opportunities.isPending}
            />
          </Card>
          <Card
            title={t.history}
            action={
              <Button variant="secondary" size="sm" onClick={() => setAddingActivity(true)}>
                <Plus strokeWidth={2} aria-hidden />
                {texts.addActivity.button}
              </Button>
            }
          >
            <ActivityTimeline
              activities={activities.data}
              loading={activities.isPending}
              opportunityTitles={oppTitles}
            />
          </Card>
        </div>
      </div>

      <SendMessageDialog
        target={messaging ? { channel: messaging, contact } : null}
        onClose={() => setMessaging(null)}
      />
      <AddActivityDialog
        open={addingActivity}
        onOpenChange={setAddingActivity}
        contactId={contact.id}
        opportunities={opportunities.data}
      />
      <OpportunityFormDialog
        open={creatingOpp}
        onOpenChange={setCreatingOpp}
        defaultContactId={contact.id}
      />
      <ContactFormDialog open={editing} onOpenChange={setEditing} contact={contact} />
      <DeleteContactDialog
        contact={contact}
        open={deleting}
        onOpenChange={setDeleting}
        onDeleted={() => navigate('/contacts', { replace: true })}
      />
    </>
  )
}

function ContactAction({
  href,
  onClick,
  label,
  className,
  children,
}: {
  href: string | null
  onClick: (() => void) | null
  label: string
  className?: string
  children: ReactNode
}) {
  if (onClick) {
    return (
      <Button variant="secondary" className={className} onClick={onClick}>
        {children}
      </Button>
    )
  }
  if (!href) {
    return (
      <Button variant="secondary" disabled className={className} aria-label={label}>
        {children}
      </Button>
    )
  }
  return (
    <Button asChild variant="secondary" className={className}>
      <a href={href}>{children}</a>
    </Button>
  )
}

function MoreMenu({ onDelete, bordered }: { onDelete: () => void; bordered?: boolean }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant={bordered ? 'secondary' : 'ghost'} size="icon" aria-label={t.more}>
          <MoreHorizontal className="size-[18px]" strokeWidth={1.75} aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem variant="danger" onSelect={onDelete}>
          <Trash2 aria-hidden />
          {t.delete}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Phone
  label: string
  value: string | null
}) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-fg-secondary" strokeWidth={1.75} aria-hidden />
      <div className="min-w-0">
        <dt className="text-small text-fg-secondary">{label}</dt>
        {/* Téléphone, email : toujours de gauche à droite, même en arabe. */}
        <dd className="text-body break-words text-fg">
          {value ? <bdi dir="ltr">{value}</bdi> : t.none}
        </dd>
      </div>
    </div>
  )
}

function OpportunityList({
  opportunities,
  stageById,
  loading,
}: {
  opportunities: Opportunity[] | undefined
  stageById: Map<string, Stage>
  loading: boolean
}) {
  const { currency } = usePreferences()
  if (loading || !opportunities) return <Spinner />
  if (opportunities.length === 0) {
    return <p className="text-small text-fg-secondary">{t.noOpportunities}</p>
  }
  const today = todayString()
  return (
    <ul className="flex flex-col gap-2">
      {opportunities.map((opp) => {
        const stage = stageById.get(opp.stage_id)
        const kind = stage?.kind ?? 'open'
        const sentence = followUpSentence(opp, kind, today)
        return (
          <li key={opp.id}>
            <Link
              to={`/opportunites/${opp.id}`}
              className="flex items-center gap-3 rounded-md border border-border px-3 py-2.5 transition-colors hover:bg-muted"
            >
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-body-strong text-fg">{opp.title}</span>
                  {stage && (
                    <Badge tone={kind === 'won' ? 'success' : kind === 'lost' ? 'danger' : 'info'}>
                      {stage.name}
                    </Badge>
                  )}
                </span>
                {sentence && (
                  <span className={cn('block text-small', toneText[sentence.tone])}>
                    {sentence.text}
                  </span>
                )}
              </span>
              <span className="text-body-strong whitespace-nowrap text-fg">
                {formatMoney(opp.amount_minor, opp.currency || currency)}
              </span>
              <ChevronRight
                className="size-4 text-fg-secondary rtl:-scale-x-100"
                strokeWidth={1.75}
                aria-hidden
              />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

function DeleteContactDialog({
  contact,
  open,
  onOpenChange,
  onDeleted,
}: {
  contact: Contact
  open: boolean
  onOpenChange: (open: boolean) => void
  onDeleted: () => void
}) {
  const deps = useContactDependencies(contact.id, open)
  const remove = useDeleteContact()
  const d = texts.contacts.delete
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={d.title(contact.name)}
      description={
        deps.data
          ? d.description(deps.data.opportunities, deps.data.activities)
          : texts.common.loading
      }
      confirmLabel={d.confirm}
      pending={remove.isPending}
      onConfirm={() =>
        remove.mutate(contact.id, {
          onSuccess: () => {
            toast(d.done)
            onOpenChange(false)
            onDeleted()
          },
          onError: (err) => toast.error(errorMessage(err)),
        })
      }
    />
  )
}

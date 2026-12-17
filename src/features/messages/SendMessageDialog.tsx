import { Mail, MessageCircle, Settings2 } from 'lucide-react'
import { useId, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'

import { Chips } from '@/components/Chips'
import { Field } from '@/components/Field'
import { FormDialog } from '@/components/FormDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { addDays, todayString } from '@/domain/followUp'
import {
  mailtoUrl,
  messageSummary,
  renderTemplate,
  whatsappMessageUrl,
  type TemplateContext,
} from '@/domain/templates'
import { useCreateActivity } from '@/features/activities/hooks'
import { useSetNextFollowUp } from '@/features/opportunities/hooks'
import { useStages } from '@/features/pipeline/hooks'
import { usePreferences } from '@/features/settings/hooks'
import { useTemplates } from '@/features/templates/hooks'
import { nextFollowUpOptions } from '@/features/today/nextFollowUp'
import { numberLocale, texts } from '@/i18n'
import { errorMessage } from '@/lib/errors'
import { openExternal } from '@/lib/external'
import type { MessageTemplate, Opportunity, TemplateChannel } from '@/types/database'

const t = texts.sendMessage

export type MessageContact = {
  id: string
  name: string
  company: string | null
  phone: string | null
  email: string | null
}

export type MessageTarget = {
  channel: TemplateChannel
  contact: MessageContact
  /** Absente depuis la fiche contact : pas de proposition de prochaine relance. */
  opportunity?: Pick<
    Opportunity,
    'id' | 'title' | 'amount_minor' | 'currency' | 'stage_id' | 'next_action_note'
  >
}

/** Fenêtre « Envoyer un message » (docs/SPEC_V2.md §3.1). */
export function SendMessageDialog({
  target,
  onClose,
}: {
  target: MessageTarget | null
  onClose: () => void
}) {
  if (!target) return null
  const key = `${target.channel}-${target.contact.id}-${target.opportunity?.id ?? ''}`
  return <SendMessageFlow key={key} target={target} onClose={onClose} />
}

function SendMessageFlow({ target, onClose }: { target: MessageTarget; onClose: () => void }) {
  const [step, setStep] = useState<'compose' | 'next'>('compose')
  const formId = useId()
  const createActivity = useCreateActivity()
  const setNext = useSetNextFollowUp()
  const { data: stages = [] } = useStages()

  const isWhatsapp = target.channel === 'whatsapp'
  const stageKind = stages.find((s) => s.id === target.opportunity?.stage_id)?.kind
  const canPlanNext = Boolean(target.opportunity) && stageKind !== 'won'

  const onSent = () => {
    if (canPlanNext) setStep('next')
    else {
      toast(t.sent)
      onClose()
    }
  }

  const send = (text: string, subject: string, url: string) => {
    openExternal(url)
    createActivity.mutate(
      {
        type: target.channel,
        note: messageSummary(subject ? `${subject} — ${text}` : text),
        contact_id: target.contact.id,
        opportunity_id: target.opportunity?.id ?? null,
      },
      { onSuccess: onSent, onError: (err) => toast.error(errorMessage(err)) },
    )
  }

  const saveNext = (date: string | null, note: string | null) => {
    if (!target.opportunity) return
    setNext.mutate(
      { id: target.opportunity.id, date, note },
      {
        onSuccess: () => {
          toast(t.nextSaved)
          onClose()
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    )
  }

  const onOpenChange = (open: boolean) => {
    if (!open) {
      if (step === 'next') toast(t.sent)
      onClose()
    }
  }

  if (step === 'next') {
    return (
      <FormDialog
        open
        onOpenChange={onOpenChange}
        title={t.nextTitle}
        description={t.nextSubtitle(target.contact.name)}
        footer={
          <>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              {t.later}
            </Button>
            <Button type="submit" form={formId} loading={setNext.isPending}>
              {texts.common.save}
            </Button>
          </>
        }
      >
        <NextForm formId={formId} onSubmit={saveNext} />
      </FormDialog>
    )
  }

  return (
    <FormDialog
      open
      onOpenChange={onOpenChange}
      title={isWhatsapp ? t.titleWhatsapp : t.titleEmail}
      description={[target.contact.name, target.opportunity?.title].filter(Boolean).join(' · ')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {texts.common.cancel}
          </Button>
          <Button type="submit" form={formId} loading={createActivity.isPending}>
            {isWhatsapp ? (
              <MessageCircle strokeWidth={1.75} aria-hidden />
            ) : (
              <Mail strokeWidth={1.75} aria-hidden />
            )}
            {isWhatsapp ? t.openWhatsapp : t.openEmail}
          </Button>
        </>
      }
    >
      <ComposeForm formId={formId} target={target} onSend={send} />
    </FormDialog>
  )
}

function ComposeForm({
  formId,
  target,
  onSend,
}: {
  formId: string
  target: MessageTarget
  onSend: (text: string, subject: string, url: string) => void
}) {
  const { firstName, countryCode } = usePreferences()
  const templatesQuery = useTemplates()
  const templates = useMemo(
    () =>
      (templatesQuery.data ?? [])
        .filter((tpl) => tpl.channel === target.channel)
        .sort((a, b) => a.position - b.position),
    [templatesQuery.data, target.channel],
  )
  const ctx: TemplateContext = {
    contactName: target.contact.name,
    company: target.contact.company,
    projectTitle: target.opportunity?.title,
    amountMinor: target.opportunity?.amount_minor,
    currency: target.opportunity?.currency,
    myFirstName: firstName,
    locale: numberLocale(),
  }

  const [templateId, setTemplateId] = useState<string | null>(null)
  const [body, setBody] = useState('')
  const [subject, setSubject] = useState('')
  const [error, setError] = useState<string>()
  const [initialized, setInitialized] = useState(false)

  const apply = (tpl: MessageTemplate) => {
    setTemplateId(tpl.id)
    setBody(renderTemplate(tpl.body, ctx))
    setSubject(renderTemplate(tpl.subject ?? '', ctx))
    setError(undefined)
  }

  // Premier modèle choisi dès que la liste est chargée (ajustement pendant le rendu).
  if (!initialized && templatesQuery.isSuccess) {
    setInitialized(true)
    const first = templates[0]
    if (first) apply(first)
  }

  const isWhatsapp = target.channel === 'whatsapp'
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const text = body.trim()
    if (!text) {
      setError(t.messageRequired)
      return
    }
    const url = isWhatsapp
      ? whatsappMessageUrl(target.contact.phone ?? '', countryCode, text)
      : mailtoUrl(target.contact.email ?? '', subject.trim(), text)
    if (!url) {
      setError(isWhatsapp ? t.noPhone : t.noEmail)
      return
    }
    onSend(text, isWhatsapp ? '' : subject.trim(), url)
  }

  return (
    <form id={formId} onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-1.5">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <legend className="text-small text-fg">{t.template}</legend>
          <Link
            to="/reglages#modeles"
            className="inline-flex items-center gap-1 rounded-sm text-small text-fg-secondary hover:text-fg hover:underline"
          >
            <Settings2 className="size-3.5" strokeWidth={1.75} aria-hidden />
            {t.manageTemplates}
          </Link>
        </div>
        {templates.length > 0 ? (
          <Chips
            label={t.template}
            value={templateId}
            onChange={(id) => {
              const tpl = templates.find((x) => x.id === id)
              if (tpl) apply(tpl)
            }}
            options={templates.map((tpl) => ({ value: tpl.id, label: tpl.name }))}
          />
        ) : (
          templatesQuery.isSuccess && (
            <p className="text-small text-fg-secondary">{t.noTemplates}</p>
          )
        )}
      </fieldset>
      {!isWhatsapp && (
        <Field label={t.subject}>
          {(p) => (
            <Input
              {...p}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={200}
            />
          )}
        </Field>
      )}
      <Field label={t.message} error={error}>
        {(p) => (
          <Textarea
            {...p}
            value={body}
            onChange={(e) => {
              setBody(e.target.value)
              setError(undefined)
            }}
            rows={isWhatsapp ? 6 : 9}
            maxLength={2000}
          />
        )}
      </Field>
    </form>
  )
}

function NextForm({
  formId,
  onSubmit,
}: {
  formId: string
  onSubmit: (date: string | null, note: string | null) => void
}) {
  const { followUpDays } = usePreferences()
  const today = todayString()
  const options = useMemo(() => nextFollowUpOptions(today, followUpDays), [today, followUpDays])
  const [date, setDate] = useState(addDays(today, followUpDays))
  const [none, setNone] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState<string>()
  const choice = none ? 'none' : (options.find((o) => o.date === date)?.value ?? null)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!none && !date) {
      setError(texts.followUpDone.dateRequired)
      return
    }
    onSubmit(none ? null : date, none ? null : note.trim() || null)
  }

  return (
    <form id={formId} onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <Chips
        label={t.nextTitle}
        value={choice}
        onChange={(value) => {
          setError(undefined)
          setNone(value === 'none')
          const option = options.find((o) => o.value === value)
          if (option?.date) setDate(option.date)
        }}
        options={options.map(({ value, label }) => ({ value, label }))}
      />
      {!none && (
        <div className="grid gap-4 md:grid-cols-2">
          <Field label={texts.followUpDone.date} error={error}>
            {(p) => (
              <Input
                {...p}
                type="date"
                min={today}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value)
                  setError(undefined)
                }}
              />
            )}
          </Field>
          <Field label={texts.followUpDone.nextNote}>
            {(p) => (
              <Input
                {...p}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={texts.followUpDone.nextNotePlaceholder}
                maxLength={500}
              />
            )}
          </Field>
        </div>
      )}
    </form>
  )
}

import { ArrowDown, ArrowUp, Copy, Mail, MessageCircle, Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useLocation } from 'react-router'
import { toast } from 'sonner'

import { Chips } from '@/components/Chips'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ErrorState } from '@/components/ErrorState'
import { Field } from '@/components/Field'
import { FormDialog } from '@/components/FormDialog'
import { Spinner } from '@/components/Spinner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  insertVariable,
  messageSummary,
  renderTemplate,
  TEMPLATE_VARIABLES,
} from '@/domain/templates'
import { usePreferences } from '@/features/settings/hooks'
import { getLocale, INTL_LOCALES, m } from '@/i18n'
import { errorMessage } from '@/lib/errors'
import type { MessageTemplate, TemplateChannel } from '@/types/database'

import {
  useCreateTemplate,
  useDeleteTemplate,
  useMoveTemplate,
  useTemplates,
  useUpdateTemplate,
} from './hooks'

const t = m.templates
const CHANNELS: TemplateChannel[] = ['whatsapp', 'email']

type Editing = { mode: 'create' } | { mode: 'edit'; template: MessageTemplate }

/** Réglages → Modèles de messages (docs/SPEC_V2.md §3.1). */
export function TemplatesSection() {
  const templates = useTemplates()
  const move = useMoveTemplate()
  const create = useCreateTemplate()
  const remove = useDeleteTemplate()
  const [editing, setEditing] = useState<Editing | null>(null)
  const [deleting, setDeleting] = useState<MessageTemplate | null>(null)
  const { hash } = useLocation()
  const loaded = templates.isSuccess

  // Lien « Gérer mes modèles » : on fait défiler jusqu'à la section.
  useEffect(() => {
    if (loaded && hash === '#modeles') document.getElementById('modeles')?.scrollIntoView?.()
  }, [loaded, hash])

  const all = templates.data ?? []
  const nextPosition = (channel: TemplateChannel) =>
    Math.max(-1, ...all.filter((x) => x.channel === channel).map((x) => x.position)) + 1

  const duplicate = (tpl: MessageTemplate) =>
    create.mutate(
      {
        name: `${tpl.name}${t.copySuffix}`,
        channel: tpl.channel,
        subject: tpl.subject,
        body: tpl.body,
        position: nextPosition(tpl.channel),
      },
      {
        onSuccess: () => toast(t.created),
        onError: (err) => toast.error(errorMessage(err)),
      },
    )

  const confirmDelete = () => {
    if (!deleting) return
    remove.mutate(deleting.id, {
      onSuccess: () => {
        toast(t.deleted)
        setDeleting(null)
      },
      onError: (err) => toast.error(errorMessage(err)),
    })
  }

  return (
    <section
      id="modeles"
      aria-labelledby="settings-templates"
      className="scroll-mt-4 rounded-lg border border-border bg-surface p-5 max-md:p-4"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id="settings-templates" className="text-title-2 text-fg">
          {t.title}
        </h2>
        <Button variant="secondary" size="sm" onClick={() => setEditing({ mode: 'create' })}>
          <Plus strokeWidth={2} aria-hidden />
          {t.add}
        </Button>
      </div>

      {templates.isPending ? (
        <div className="flex justify-center py-6">
          <Spinner />
        </div>
      ) : templates.isError ? (
        <ErrorState error={templates.error} onRetry={() => void templates.refetch()} />
      ) : (
        <div className="flex flex-col gap-5">
          {CHANNELS.map((channel) => {
            const items = all
              .filter((x) => x.channel === channel)
              .sort((a, b) => a.position - b.position)
            const Icon = channel === 'whatsapp' ? MessageCircle : Mail
            return (
              <div key={channel}>
                <h3 className="mb-2 flex items-center gap-1.5 text-small font-medium text-fg-secondary">
                  <Icon className="size-4" strokeWidth={1.75} aria-hidden />
                  {t.channels[channel]}
                </h3>
                {items.length === 0 ? (
                  <p className="text-small text-fg-secondary">{t.empty}</p>
                ) : (
                  <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
                    {items.map((tpl, index) => (
                      <li key={tpl.id} className="flex items-center gap-2 px-3 py-2.5">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-body-strong text-fg">{tpl.name}</p>
                          <p className="truncate text-small text-fg-secondary">
                            {messageSummary(tpl.body, 90)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <IconButton
                            label={t.moveUp(tpl.name)}
                            icon={ArrowUp}
                            disabled={index === 0 || move.isPending}
                            onClick={() =>
                              move.mutate(
                                { templates: items, id: tpl.id, direction: -1 },
                                { onError: (err) => toast.error(errorMessage(err)) },
                              )
                            }
                          />
                          <IconButton
                            label={t.moveDown(tpl.name)}
                            icon={ArrowDown}
                            disabled={index === items.length - 1 || move.isPending}
                            onClick={() =>
                              move.mutate(
                                { templates: items, id: tpl.id, direction: 1 },
                                { onError: (err) => toast.error(errorMessage(err)) },
                              )
                            }
                          />
                          <IconButton
                            label={t.duplicate(tpl.name)}
                            icon={Copy}
                            disabled={create.isPending}
                            onClick={() => duplicate(tpl)}
                          />
                          <IconButton
                            label={t.edit(tpl.name)}
                            icon={Pencil}
                            onClick={() => setEditing({ mode: 'edit', template: tpl })}
                          />
                          <IconButton
                            label={t.remove(tpl.name)}
                            icon={Trash2}
                            onClick={() => setDeleting(tpl)}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )
          })}
        </div>
      )}

      {editing && (
        <TemplateFormDialog
          key={editing.mode === 'edit' ? editing.template.id : 'new'}
          editing={editing}
          nextPosition={nextPosition}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t.deleteTitle(deleting?.name ?? '')}
        description={t.deleteDescription}
        confirmLabel={t.deleteConfirm}
        onConfirm={confirmDelete}
        pending={remove.isPending}
      />
    </section>
  )
}

function IconButton({
  label,
  icon: Icon,
  onClick,
  disabled,
}: {
  label: string
  icon: typeof Mail
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
    >
      <Icon strokeWidth={1.75} aria-hidden />
    </Button>
  )
}

function TemplateFormDialog({
  editing,
  nextPosition,
  onClose,
}: {
  editing: Editing
  nextPosition: (channel: TemplateChannel) => number
  onClose: () => void
}) {
  const initial = editing.mode === 'edit' ? editing.template : null
  const formId = useId()
  const create = useCreateTemplate()
  const update = useUpdateTemplate()
  const { firstName } = usePreferences()
  const bodyRef = useRef<HTMLTextAreaElement>(null)

  const [name, setName] = useState(initial?.name ?? '')
  const [channel, setChannel] = useState<TemplateChannel>(initial?.channel ?? 'whatsapp')
  const [subject, setSubject] = useState(initial?.subject ?? '')
  const [body, setBody] = useState(initial?.body ?? '')
  const [errors, setErrors] = useState<{ name?: string; body?: string }>({})

  const isEmail = channel === 'email'
  const sample = {
    contactName: t.sample.contactName,
    company: t.sample.company,
    projectTitle: t.sample.projectTitle,
    amountMinor: 2_400_000,
    currency: 'TND',
    myFirstName: firstName,
    intlLocale: INTL_LOCALES[getLocale()],
  }

  const insert = (variable: (typeof TEMPLATE_VARIABLES)[number]) => {
    const el = bodyRef.current
    const start = el?.selectionStart ?? body.length
    const end = el?.selectionEnd ?? body.length
    const next = insertVariable(body, start, end, variable)
    setBody(next.text)
    setErrors((e) => ({ ...e, body: undefined }))
    requestAnimationFrame(() => {
      el?.focus()
      el?.setSelectionRange(next.cursor, next.cursor)
    })
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const values = { name: name.trim(), body: body.trim(), subject: subject.trim() || null }
    const nextErrors = {
      name: values.name ? undefined : t.form.nameRequired,
      body: values.body ? undefined : t.form.bodyRequired,
    }
    if (nextErrors.name || nextErrors.body) {
      setErrors(nextErrors)
      return
    }
    const options = {
      onSuccess: () => {
        toast(initial ? t.saved : t.created)
        onClose()
      },
      onError: (err: unknown) => toast.error(errorMessage(err)),
    }
    const finalSubject = isEmail ? values.subject : null
    if (initial) {
      update.mutate(
        { id: initial.id, patch: { name: values.name, body: values.body, subject: finalSubject } },
        options,
      )
    } else {
      create.mutate(
        {
          name: values.name,
          channel,
          subject: finalSubject,
          body: values.body,
          position: nextPosition(channel),
        },
        options,
      )
    }
  }

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={initial ? t.form.editTitle : t.form.createTitle}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {m.common.cancel}
          </Button>
          <Button type="submit" form={formId} loading={create.isPending || update.isPending}>
            {m.common.save}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <Field label={t.form.name} error={errors.name}>
          {(p) => (
            <Input
              {...p}
              value={name}
              placeholder={t.form.namePlaceholder}
              maxLength={80}
              onChange={(e) => {
                setName(e.target.value)
                setErrors((x) => ({ ...x, name: undefined }))
              }}
            />
          )}
        </Field>
        {!initial && (
          <Chips
            label={t.form.channel}
            value={channel}
            onChange={setChannel}
            options={CHANNELS.map((c) => ({
              value: c,
              label: t.channels[c],
              icon: c === 'whatsapp' ? MessageCircle : Mail,
            }))}
          />
        )}
        {isEmail && (
          <Field label={t.form.subject}>
            {(p) => (
              <Input
                {...p}
                value={subject}
                maxLength={200}
                onChange={(e) => setSubject(e.target.value)}
              />
            )}
          </Field>
        )}
        <div className="flex flex-col gap-1.5">
          <p className="text-small text-fg">{t.form.variables}</p>
          <div className="flex flex-wrap gap-1.5">
            {TEMPLATE_VARIABLES.map((variable) => (
              <Button
                key={variable}
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => insert(variable)}
              >
                <Plus className="size-3.5" strokeWidth={2} aria-hidden />
                {t.variables[variable]}
              </Button>
            ))}
          </div>
          <p className="text-small text-fg-secondary">{t.help}</p>
        </div>
        <Field label={t.form.body} error={errors.body}>
          {(p) => (
            <Textarea
              {...p}
              ref={bodyRef}
              value={body}
              rows={7}
              maxLength={2000}
              onChange={(e) => {
                setBody(e.target.value)
                setErrors((x) => ({ ...x, body: undefined }))
              }}
            />
          )}
        </Field>
        <div className="rounded-md bg-muted p-3">
          <p className="text-small font-medium text-fg">
            {t.form.preview}{' '}
            <span className="font-normal text-fg-secondary">· {t.form.previewHelp}</span>
          </p>
          {isEmail && subject.trim() && (
            <p className="mt-2 text-body-strong text-fg">{renderTemplate(subject, sample)}</p>
          )}
          <p className="mt-1 text-body whitespace-pre-wrap text-fg" data-testid="template-preview">
            {renderTemplate(body, sample)}
          </p>
        </div>
      </form>
    </FormDialog>
  )
}

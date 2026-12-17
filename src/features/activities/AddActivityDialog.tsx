import { Check } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { toast } from 'sonner'

import { Chips } from '@/components/Chips'
import { Field } from '@/components/Field'
import { FormDialog } from '@/components/FormDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { ActivityInput } from '@/data/activities'
import { parseDateString, todayString } from '@/domain/followUp'
import { texts } from '@/i18n'
import { errorMessage } from '@/lib/errors'
import type { ActivityOutcome } from '@/types/database'

import { activityIcons, MANUAL_TYPES, OUTCOMES, type ManualActivityType } from './activityIcons'
import { useCreateActivity } from './hooks'

const t = texts.addActivity

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  contactId: string
  /** Fiche opportunité : l'échange y est rattaché d'office. */
  opportunityId?: string
  /** Fiche contact : choix facultatif de l'opportunité concernée. */
  opportunities?: { id: string; title: string }[]
}

/** Fenêtre « Ajouter un échange » (fiches contact et opportunité). */
export function AddActivityDialog({
  open,
  onOpenChange,
  contactId,
  opportunityId,
  opportunities,
}: Props) {
  const formId = useId()
  const create = useCreateActivity()

  const submit = (input: ActivityInput) =>
    create.mutate(input, {
      onSuccess: () => {
        toast(t.saved)
        onOpenChange(false)
      },
      onError: (err) => toast.error(errorMessage(err)),
    })

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t.title}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            {texts.common.cancel}
          </Button>
          <Button type="submit" form={formId} loading={create.isPending}>
            <Check strokeWidth={2} aria-hidden />
            {texts.common.save}
          </Button>
        </>
      }
    >
      {open && (
        <ActivityForm
          formId={formId}
          contactId={contactId}
          opportunityId={opportunityId}
          opportunities={opportunities}
          onSubmit={submit}
        />
      )}
    </FormDialog>
  )
}

/** Date choisie → horodatage : maintenant si c'est aujourd'hui, sinon midi (heure locale). */
function occurredAt(date: string, today: string): string {
  if (date === today) return new Date().toISOString()
  const day = parseDateString(date)
  day.setHours(12)
  return day.toISOString()
}

function ActivityForm({
  formId,
  contactId,
  opportunityId,
  opportunities,
  onSubmit,
}: Omit<Props, 'open' | 'onOpenChange'> & {
  formId: string
  onSubmit: (input: ActivityInput) => void
}) {
  const today = todayString()
  const f = texts.followUpDone
  const [type, setType] = useState<ManualActivityType>('call')
  const [outcome, setOutcome] = useState<ActivityOutcome | null>(null)
  const [note, setNote] = useState('')
  const [date, setDate] = useState(today)
  const [linked, setLinked] = useState('')

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    onSubmit({
      contact_id: contactId,
      opportunity_id: opportunityId ?? (linked || null),
      type,
      outcome,
      note: note.trim() || null,
      occurred_at: occurredAt(date || today, today),
    })
  }

  return (
    <form id={formId} onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <fieldset>
        <legend className="mb-1.5 text-small text-fg">{f.type}</legend>
        <Chips
          label={f.type}
          value={type}
          onChange={setType}
          options={MANUAL_TYPES.map((value) => ({
            value,
            label: texts.activities.types[value],
            icon: activityIcons[value],
          }))}
        />
      </fieldset>
      <fieldset>
        <legend className="mb-1.5 text-small text-fg">
          {f.outcome} <span className="text-fg-secondary">({texts.common.optional})</span>
        </legend>
        <Chips
          label={f.outcome}
          value={outcome}
          onChange={setOutcome}
          onClear={() => setOutcome(null)}
          options={OUTCOMES.map((value) => ({ value, label: texts.activities.outcomes[value] }))}
        />
      </fieldset>
      <Field label={`${f.note} (${texts.common.optional})`}>
        {(p) => (
          <Textarea
            {...p}
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={f.notePlaceholder}
            maxLength={2000}
          />
        )}
      </Field>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label={t.date}>
          {(p) => (
            <Input
              {...p}
              type="date"
              max={today}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          )}
        </Field>
        {!opportunityId && opportunities && opportunities.length > 0 && (
          <Field label={t.opportunity}>
            {(p) => (
              <NativeSelect {...p} value={linked} onChange={(e) => setLinked(e.target.value)}>
                <option value="">{t.noOpportunity}</option>
                {opportunities.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.title}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
        )}
      </div>
    </form>
  )
}

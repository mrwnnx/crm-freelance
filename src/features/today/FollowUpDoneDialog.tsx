import { Check } from 'lucide-react'
import { useId, useMemo, useState, type FormEvent } from 'react'
import { toast } from 'sonner'

import { Chips } from '@/components/Chips'
import { Field } from '@/components/Field'
import { FormDialog } from '@/components/FormDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/select'
import type { OpportunityWithContact } from '@/data/opportunities'
import { addDays, todayString } from '@/domain/followUp'
import {
  activityIcons,
  MANUAL_TYPES,
  OUTCOMES,
  type ManualActivityType,
} from '@/features/activities/activityIcons'
import { useCompleteFollowUp, type CompleteFollowUpInput } from '@/features/opportunities/hooks'
import { useStages } from '@/features/pipeline/hooks'
import { usePreferences } from '@/features/settings/hooks'
import { fr } from '@/i18n/fr'
import { errorMessage } from '@/lib/errors'
import type { ActivityOutcome } from '@/types/database'

const t = fr.followUpDone

type Props = {
  opportunity: OpportunityWithContact | null
  onOpenChange: (open: boolean) => void
}

/** Fenêtre « Relance faite » (capture 12) : échange + prochaine relance + étape, une seule sauvegarde. */
export function FollowUpDoneDialog({ opportunity, onOpenChange }: Props) {
  const formId = useId()
  const complete = useCompleteFollowUp()
  const subtitle = opportunity
    ? [opportunity.contact?.name, opportunity.title].filter(Boolean).join(' · ')
    : undefined

  const submit = (input: CompleteFollowUpInput) =>
    complete.mutate(input, {
      onSuccess: () => {
        toast(t.saved)
        onOpenChange(false)
      },
      onError: (err) => toast.error(errorMessage(err)),
    })

  return (
    <FormDialog
      open={opportunity !== null}
      onOpenChange={onOpenChange}
      title={t.title}
      description={subtitle}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            {fr.common.cancel}
          </Button>
          <Button type="submit" form={formId} loading={complete.isPending}>
            <Check strokeWidth={2} aria-hidden />
            {fr.common.save}
          </Button>
        </>
      }
    >
      {/* Monté à chaque ouverture : l'état repart de zéro. */}
      {opportunity && <DoneForm formId={formId} opportunity={opportunity} onSubmit={submit} />}
    </FormDialog>
  )
}

type NextChoice = 'tomorrow' | 'days' | 'week' | 'none'

function DoneForm({
  formId,
  opportunity,
  onSubmit,
}: {
  formId: string
  opportunity: OpportunityWithContact
  onSubmit: (input: CompleteFollowUpInput) => void
}) {
  const { followUpDays } = usePreferences()
  const { data: stages = [] } = useStages()
  const today = todayString()

  const nextOptions = useMemo(() => {
    const all: { value: NextChoice; label: string; date: string | null }[] = [
      { value: 'tomorrow', label: t.tomorrow, date: addDays(today, 1) },
      { value: 'days', label: t.inDays(followUpDays), date: addDays(today, followUpDays) },
      { value: 'week', label: t.inWeek, date: addDays(today, 7) },
      { value: 'none', label: t.noFollowUp, date: null },
    ]
    // Évite deux puces identiques si le délai par défaut vaut 1 ou 7 jours.
    return all.filter((o, i) => o.date === null || all.findIndex((x) => x.date === o.date) === i)
  }, [today, followUpDays])

  const [type, setType] = useState<ManualActivityType>('call')
  const [outcome, setOutcome] = useState<ActivityOutcome | null>(null)
  const [note, setNote] = useState('')
  const [nextDate, setNextDate] = useState<string>(addDays(today, followUpDays))
  const [noFollowUp, setNoFollowUp] = useState(false)
  const [nextNote, setNextNote] = useState('')
  const [stageId, setStageId] = useState('')
  const [dateError, setDateError] = useState<string>()

  const currentStage = stages.find((s) => s.id === opportunity.stage_id)
  const nextChoice: NextChoice | null = noFollowUp
    ? 'none'
    : (nextOptions.find((o) => o.date === nextDate)?.value ?? null)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!noFollowUp && !nextDate) {
      setDateError(t.dateRequired)
      return
    }
    const to = stages.find((s) => s.id === stageId)
    onSubmit({
      opportunity,
      activity: { type, outcome, note: note.trim() || null },
      next: {
        date: noFollowUp ? null : nextDate,
        note: noFollowUp ? null : nextNote.trim() || null,
      },
      move: to && currentStage ? { from: currentStage, to } : undefined,
    })
  }

  return (
    <form id={formId} onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-small text-fg">{t.type}</legend>
        <Chips
          label={t.type}
          value={type}
          onChange={setType}
          options={MANUAL_TYPES.map((value) => ({
            value,
            label: fr.activities.types[value],
            icon: activityIcons[value],
          }))}
        />
      </fieldset>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-small text-fg">
          {t.outcome} <span className="text-fg-secondary">({fr.common.optional})</span>
        </legend>
        <Chips
          label={t.outcome}
          value={outcome}
          onChange={setOutcome}
          onClear={() => setOutcome(null)}
          options={OUTCOMES.map((value) => ({ value, label: fr.activities.outcomes[value] }))}
        />
      </fieldset>
      <Field label={`${t.note} (${fr.common.optional})`}>
        {(p) => (
          <Input
            {...p}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t.notePlaceholder}
            maxLength={2000}
          />
        )}
      </Field>

      <div className="border-t border-border pt-4">
        <h3 className="mb-3 text-title-2 text-fg">{t.next}</h3>
        <Chips
          label={t.next}
          value={nextChoice}
          onChange={(value) => {
            setDateError(undefined)
            const option = nextOptions.find((o) => o.value === value)
            setNoFollowUp(value === 'none')
            if (option?.date) setNextDate(option.date)
          }}
          options={nextOptions.map(({ value, label }) => ({ value, label }))}
        />
        {!noFollowUp && (
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <Field label={t.date} error={dateError}>
              {(p) => (
                <Input
                  {...p}
                  type="date"
                  min={today}
                  value={nextDate}
                  onChange={(e) => {
                    setNextDate(e.target.value)
                    setDateError(undefined)
                  }}
                />
              )}
            </Field>
            <Field label={t.nextNote}>
              {(p) => (
                <Input
                  {...p}
                  value={nextNote}
                  onChange={(e) => setNextNote(e.target.value)}
                  placeholder={t.nextNotePlaceholder}
                  maxLength={500}
                />
              )}
            </Field>
          </div>
        )}
      </div>

      <Field label={`${t.stage} (${fr.common.optional})`}>
        {(p) => (
          <NativeSelect {...p} value={stageId} onChange={(e) => setStageId(e.target.value)}>
            <option value="">{t.keepStage(currentStage?.name ?? '')}</option>
            {stages
              .filter((s) => s.id !== opportunity.stage_id)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {fr.opportunities.stageOption(s.name, s.default_probability)}
                </option>
              ))}
          </NativeSelect>
        )}
      </Field>
    </form>
  )
}

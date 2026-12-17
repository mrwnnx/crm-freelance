import { zodResolver } from '@hookform/resolvers/zod'
import { Check } from 'lucide-react'
import { useEffect, useId } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

import { Field } from '@/components/Field'
import { FormDialog } from '@/components/FormDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/select'
import { suggestNextDate, todayString } from '@/domain/followUp'
import { CURRENCIES } from '@/domain/money'
import { initialProbability } from '@/domain/probability'
import { useContacts } from '@/features/contacts/hooks'
import { useStages } from '@/features/pipeline/hooks'
import { usePreferences } from '@/features/settings/hooks'
import { texts } from '@/i18n'
import { parseAmount } from '@/lib/format'
import { errorMessage } from '@/lib/errors'
import type { Opportunity } from '@/types/database'

import { ContactPicker, type ContactChoice } from './ContactPicker'
import { useCreateOpportunity } from './hooks'

const t = texts.opportunities.form

const schema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, { error: () => t.nameRequired })
      .max(120),
    contact: z
      .custom<ContactChoice | null>()
      .refine((value) => value !== null, { error: () => t.contactRequired }),
    stageId: z.string().min(1),
    amount: z.string().trim(),
    currency: z.enum(CURRENCIES),
    expectedClose: z.string(),
    nextActionDate: z.string(),
    nextActionNote: z.string().trim().max(500),
  })
  .refine((v) => v.amount === '' || parseAmount(v.amount, v.currency) !== null, {
    path: ['amount'],
    error: () => t.amountInvalid,
  })
type FormInput = z.input<typeof schema>
type Values = z.output<typeof schema>

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Contact pré-sélectionné (depuis la fiche contact). */
  defaultContactId?: string
  /** Étape pré-sélectionnée (bouton « Ajouter » d'une colonne). */
  defaultStageId?: string
  onCreated?: (opportunity: Opportunity) => void
}

export function OpportunityFormDialog({
  open,
  onOpenChange,
  defaultContactId,
  defaultStageId,
  onCreated,
}: Props) {
  const formId = useId()
  const prefs = usePreferences()
  const { data: stages = [] } = useStages()
  const { data: contacts = [], isSuccess: contactsReady } = useContacts()
  const create = useCreateOpportunity()
  const openStages = stages.filter((s) => s.kind === 'open')
  const ready = stages.length > 0 && contactsReady

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<FormInput, unknown, Values>({ resolver: zodResolver(schema) })

  // Réinitialise le formulaire à chaque ouverture.
  useEffect(() => {
    if (!open) return
    const currency = (CURRENCIES as readonly string[]).includes(prefs.currency)
      ? (prefs.currency as FormInput['currency'])
      : 'TND'
    const preset = contacts.find((c) => c.id === defaultContactId)
    reset({
      title: '',
      contact: preset ? { kind: 'existing', contact: preset } : null,
      stageId: defaultStageId ?? openStages[0]?.id ?? '',
      amount: '',
      currency,
      expectedClose: '',
      nextActionDate: suggestNextDate(todayString(), prefs.followUpDays),
      nextActionNote: '',
    })
    // Réinitialisé à l'ouverture, et une fois quand les listes arrivent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultContactId, defaultStageId, ready])

  const onSubmit = (values: Values) => {
    const contact = values.contact
    if (!contact) return
    const stage = stages.find((s) => s.id === values.stageId)
    if (!stage) return
    const probability = initialProbability(stage)
    create.mutate(
      {
        title: values.title,
        stage_id: stage.id,
        amount_minor: parseAmount(values.amount, values.currency) ?? 0,
        currency: values.currency,
        ...probability,
        expected_close_date: values.expectedClose || null,
        next_action_date: values.nextActionDate || null,
        next_action_note: values.nextActionNote || null,
        contact:
          contact.kind === 'existing' ? { id: contact.contact.id } : { newName: contact.name },
        createdNote: texts.opportunities.createdNote(stage.name, probability.probability),
      },
      {
        onSuccess: (opportunity) => {
          toast(t.created)
          onOpenChange(false)
          onCreated?.(opportunity)
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    )
  }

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
            {t.submit}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-4"
      >
        <Field label={`${t.name} *`} error={errors.title?.message}>
          {(p) => (
            <Input
              {...p}
              {...register('title')}
              placeholder={t.namePlaceholder}
              autoComplete="off"
            />
          )}
        </Field>
        <Field label={`${t.contact} *`} error={errors.contact?.message}>
          {(p) => (
            <Controller
              control={control}
              name="contact"
              render={({ field }) => (
                <ContactPicker
                  contacts={contacts}
                  value={field.value ?? null}
                  onChange={field.onChange}
                  fieldProps={p}
                />
              )}
            />
          )}
        </Field>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label={t.stage}>
            {(p) => (
              <NativeSelect {...p} {...register('stageId')}>
                {openStages.map((s) => (
                  <option key={s.id} value={s.id}>
                    {texts.opportunities.stageOption(s.name, s.default_probability)}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field label={t.expectedClose}>
            {(p) => <Input {...p} {...register('expectedClose')} type="date" />}
          </Field>
          <Field label={t.amount} error={errors.amount?.message}>
            {(p) => (
              <Input
                {...p}
                {...register('amount')}
                inputMode="decimal"
                placeholder={t.amountPlaceholder}
                autoComplete="off"
              />
            )}
          </Field>
          <Field label={t.currency}>
            {(p) => (
              <NativeSelect {...p} {...register('currency')}>
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {texts.currencies[c]}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field label={t.nextAction}>
            {(p) => <Input {...p} {...register('nextActionDate')} type="date" />}
          </Field>
          <Field label={t.nextActionNote}>
            {(p) => (
              <Input
                {...p}
                {...register('nextActionNote')}
                placeholder={t.nextActionNotePlaceholder}
                autoComplete="off"
              />
            )}
          </Field>
        </div>
      </form>
    </FormDialog>
  )
}

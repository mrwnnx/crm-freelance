import { zodResolver } from '@hookform/resolvers/zod'
import { Check } from 'lucide-react'
import { useEffect, useId, useMemo } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { z } from 'zod'

import { Callout } from '@/components/Callout'
import { Field } from '@/components/Field'
import { FormDialog } from '@/components/FormDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { findDuplicate, formatPhoneForStorage } from '@/domain/contacts'
import { willAddCountryCode } from '@/domain/phone'
import { usePreferences } from '@/features/settings/hooks'
import { texts } from '@/i18n'
import { errorMessage } from '@/lib/errors'
import type { Contact, ContactSource } from '@/types/database'

import { useContacts, useCreateContact, useUpdateContact } from './hooks'

const SOURCES = Object.keys(texts.sources) as ContactSource[]
const t = texts.contacts.form

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: () => t.nameRequired })
    .max(120),
  company: z.string().trim().max(120),
  source: z.enum(SOURCES as [ContactSource, ...ContactSource[]]),
  phone: z.string().trim().max(40),
  email: z.union([
    z.literal(''),
    z
      .string()
      .trim()
      .pipe(z.email({ error: () => texts.validation.emailInvalid })),
  ]),
  notes: z.string().max(5000),
})
type Values = z.infer<typeof schema>

function toValues(contact?: Contact | null): Values {
  return {
    name: contact?.name ?? '',
    company: contact?.company ?? '',
    source: contact?.source ?? 'autre',
    phone: contact?.phone ?? '',
    email: contact?.email ?? '',
    notes: contact?.notes ?? '',
  }
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Contact à modifier ; absent pour une création. */
  contact?: Contact | null
  onSaved?: (contact: Contact) => void
  /** Pré-remplit le nom (création à la volée depuis une opportunité). */
  defaultName?: string
}

export function ContactFormDialog({ open, onOpenChange, contact, onSaved, defaultName }: Props) {
  const formId = useId()
  const isEdit = Boolean(contact)
  const { countryCode } = usePreferences()
  const { data: contacts = [] } = useContacts()
  const create = useCreateContact()
  const update = useUpdateContact(contact?.id ?? '')
  const pending = create.isPending || update.isPending

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: toValues(contact) })

  useEffect(() => {
    if (open)
      reset({ ...toValues(contact), ...(defaultName && !contact ? { name: defaultName } : {}) })
  }, [open, contact, defaultName, reset])

  const [email, phone] = useWatch({ control, name: ['email', 'phone'] })
  const duplicate = useMemo(
    () => findDuplicate(contacts, { email, phone }, countryCode, contact?.id),
    [contacts, email, phone, countryCode, contact?.id],
  )

  const onSubmit = (values: Values) => {
    const input = {
      name: values.name,
      company: values.company || null,
      source: values.source,
      phone: formatPhoneForStorage(values.phone, countryCode),
      email: values.email ? values.email.toLowerCase() : null,
      notes: values.notes.trim() || null,
    }
    const callbacks = {
      onSuccess: (saved: Contact) => {
        toast(isEdit ? t.updated : t.created)
        onOpenChange(false)
        onSaved?.(saved)
      },
      onError: (err: unknown) => toast.error(errorMessage(err)),
    }
    if (isEdit) update.mutate(input, callbacks)
    else create.mutate(input, callbacks)
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? t.editTitle : t.createTitle}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            {texts.common.cancel}
          </Button>
          <Button type="submit" form={formId} loading={pending}>
            <Check strokeWidth={2} aria-hidden />
            {isEdit ? texts.common.save : t.create}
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
        <Field label={`${t.name} *`} error={errors.name?.message}>
          {(p) => (
            <Input
              {...p}
              {...register('name')}
              placeholder={t.namePlaceholder}
              autoComplete="off"
            />
          )}
        </Field>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label={t.company}>
            {(p) => (
              <Input
                {...p}
                {...register('company')}
                placeholder={t.companyPlaceholder}
                autoComplete="off"
              />
            )}
          </Field>
          <Field label={t.source}>
            {(p) => (
              <NativeSelect {...p} {...register('source')}>
                {SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {texts.sources[s]}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field
            label={t.phone}
            help={willAddCountryCode(phone) ? t.countryCodeAdded(countryCode) : undefined}
          >
            {(p) => (
              <Input
                {...p}
                {...register('phone')}
                type="tel"
                inputMode="tel"
                placeholder={t.phonePlaceholder}
                autoComplete="off"
              />
            )}
          </Field>
          <Field label={t.email} error={errors.email?.message}>
            {(p) => (
              <Input
                {...p}
                {...register('email')}
                type="email"
                inputMode="email"
                placeholder={t.emailPlaceholder}
                autoComplete="off"
              />
            )}
          </Field>
        </div>
        {duplicate && (
          <Callout
            tone="warning"
            action={
              <Button asChild variant="ghost" size="sm">
                <Link to={`/contacts/${duplicate.contact.id}`} onClick={() => onOpenChange(false)}>
                  {t.seeContact}
                </Link>
              </Button>
            }
          >
            {duplicate.field === 'email'
              ? t.duplicateEmail(duplicate.contact.name)
              : t.duplicatePhone(duplicate.contact.name)}
          </Callout>
        )}
        <Field label={t.notes}>
          {(p) => (
            <Textarea {...p} {...register('notes')} placeholder={t.notesPlaceholder} rows={3} />
          )}
        </Field>
      </form>
    </FormDialog>
  )
}

import { zodResolver } from '@hookform/resolvers/zod'
import { Check, LogOut, Monitor, Moon, Sun } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

import { useTheme, type ThemePreference } from '@/app/theme'
import { ErrorState } from '@/components/ErrorState'
import { Field } from '@/components/Field'
import { LegalFooter } from '@/components/LegalFooter'
import { PageHeader } from '@/components/PageHeader'
import { Spinner } from '@/components/Spinner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/select'
import { signOut } from '@/data/auth'
import { CURRENCIES } from '@/domain/money'
import { AppSection } from '@/features/app/AppSection'
import { useAuth } from '@/features/auth/authContext'
import { GoalSettingsSection } from '@/features/dashboard/GoalSettingsSection'
import { StagesSection } from '@/features/pipeline/StagesSection'
import { TemplatesSection } from '@/features/templates/TemplatesSection'
import { fr } from '@/i18n/fr'
import { errorMessage } from '@/lib/errors'
import { cn } from '@/lib/utils'

import { useProfile, useUpdateProfile } from './hooks'

const themeOptions: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: fr.theme.light, icon: Sun },
  { value: 'dark', label: fr.theme.dark, icon: Moon },
  { value: 'system', label: fr.theme.system, icon: Monitor },
]

const schema = z.object({
  firstName: z.string().trim().min(1, fr.validation.firstNameRequired).max(60),
  currency: z.enum(CURRENCIES),
  followUpDays: z.coerce
    .number<string>()
    .int(fr.validation.daysRange)
    .min(1, fr.validation.daysRange)
    .max(60, fr.validation.daysRange),
})
type FormInput = z.input<typeof schema>
type FormOutput = z.output<typeof schema>

export function SettingsPage() {
  const profile = useProfile()

  return (
    <>
      <PageHeader title={fr.pages.settings.title} subtitle={fr.pages.settings.subtitle} />
      <div className="flex max-w-xl flex-col gap-4">
        {profile.isPending ? (
          <div className="flex justify-center py-10">
            <Spinner />
          </div>
        ) : profile.isError ? (
          <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />
        ) : (
          <ProfileForm
            firstName={profile.data?.first_name ?? ''}
            currency={profile.data?.default_currency ?? 'TND'}
            followUpDays={profile.data?.follow_up_default_days ?? 3}
          />
        )}
        <GoalSettingsSection />
        <StagesSection />
        <TemplatesSection />
        <AppSection />
        <ThemeSection />
        <AccountSection />
        <LegalFooter className="mt-2" />
      </div>
    </>
  )
}

function Section({ title, id, children }: { title: string; id: string; children: ReactNode }) {
  return (
    <section
      aria-labelledby={id}
      className="rounded-lg border border-border bg-surface p-5 max-md:p-4"
    >
      <h2 id={id} className="mb-4 text-title-2 text-fg">
        {title}
      </h2>
      {children}
    </section>
  )
}

function ProfileForm(defaults: { firstName: string; currency: string; followUpDays: number }) {
  const { user } = useAuth()
  const update = useUpdateProfile()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: defaults.firstName,
      currency: (CURRENCIES as readonly string[]).includes(defaults.currency)
        ? (defaults.currency as FormInput['currency'])
        : 'TND',
      followUpDays: String(defaults.followUpDays),
    },
  })

  const onSubmit = (values: FormOutput) =>
    update.mutate(
      {
        first_name: values.firstName,
        default_currency: values.currency,
        follow_up_default_days: values.followUpDays,
      },
      {
        onSuccess: () => {
          reset({ ...values, followUpDays: String(values.followUpDays) })
          toast(fr.settings.saved)
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    )

  return (
    <Section title={fr.settings.profile} id="settings-profile">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label={fr.settings.firstName} error={errors.firstName?.message}>
            {(p) => <Input {...p} {...register('firstName')} autoComplete="given-name" />}
          </Field>
          <Field label={fr.settings.email}>
            {(p) => <Input {...p} value={user?.email ?? ''} readOnly disabled />}
          </Field>
          <Field label={fr.settings.currency} error={errors.currency?.message}>
            {(p) => (
              <NativeSelect {...p} {...register('currency')}>
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {fr.currencies[c]}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field
            label={`${fr.settings.followUpDays} (${fr.settings.days})`}
            error={errors.followUpDays?.message}
            help={fr.settings.followUpDaysHelp}
          >
            {(p) => (
              <Input
                {...p}
                {...register('followUpDays')}
                type="number"
                inputMode="numeric"
                min={1}
                max={60}
              />
            )}
          </Field>
        </div>
        <div className="flex justify-end">
          <Button type="submit" loading={update.isPending} disabled={!isDirty}>
            <Check strokeWidth={2} aria-hidden />
            {fr.common.save}
          </Button>
        </div>
      </form>
    </Section>
  )
}

function ThemeSection() {
  const { theme, setTheme } = useTheme()
  return (
    <Section title={fr.theme.label} id="settings-theme">
      {/* Puces de choix : sélectionnée = fond accent-soft + bordure accent */}
      <div role="radiogroup" aria-labelledby="settings-theme" className="flex flex-wrap gap-2">
        {themeOptions.map(({ value, label, icon: Icon }) => {
          const selected = theme === value
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setTheme(value)}
              className={cn(
                'touch-target inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-body-strong transition-colors',
                selected
                  ? 'border-accent bg-accent-soft text-fg'
                  : 'border-border bg-surface text-fg-secondary hover:bg-muted hover:text-fg',
              )}
            >
              <Icon className="size-4" strokeWidth={1.75} aria-hidden />
              {label}
            </button>
          )
        })}
      </div>
    </Section>
  )
}

function AccountSection() {
  const [pending, setPending] = useState(false)
  // Après la déconnexion, <RequireAuth> renvoie vers /connexion.
  const onSignOut = async () => {
    setPending(true)
    try {
      await signOut()
    } catch (err) {
      setPending(false)
      toast.error(errorMessage(err))
    }
  }
  return (
    <Section title={fr.settings.account} id="settings-account">
      <Button
        variant="secondary"
        onClick={onSignOut}
        loading={pending}
        loadingText={fr.settings.signingOut}
      >
        <LogOut strokeWidth={1.75} aria-hidden />
        {fr.settings.signOut}
      </Button>
    </Section>
  )
}

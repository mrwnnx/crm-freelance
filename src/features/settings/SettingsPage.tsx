import { zodResolver } from '@hookform/resolvers/zod'
import { Check, LogOut, Monitor, Moon, Sun } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

import { useLanguage } from '@/app/language'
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
import { ClaudeAccessSection } from '@/features/claude/ClaudeAccessSection'
import { GoalSettingsSection } from '@/features/dashboard/GoalSettingsSection'
import { StagesSection } from '@/features/pipeline/StagesSection'
import { TemplatesSection } from '@/features/templates/TemplatesSection'
import { LANGUAGE_NAMES, LANGUAGES, texts } from '@/i18n'
import { errorMessage } from '@/lib/errors'
import { cn } from '@/lib/utils'

import { useProfile, useSaveLanguage, useUpdateProfile } from './hooks'

const themeOptions: { value: ThemePreference; icon: typeof Sun }[] = [
  { value: 'light', icon: Sun },
  { value: 'dark', icon: Moon },
  { value: 'system', icon: Monitor },
]

const daysRange = { error: () => texts.validation.daysRange }

const schema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, { error: () => texts.validation.firstNameRequired })
    .max(60),
  currency: z.enum(CURRENCIES),
  followUpDays: z.coerce.number<string>().int(daysRange).min(1, daysRange).max(60, daysRange),
})
type FormInput = z.input<typeof schema>
type FormOutput = z.output<typeof schema>

export function SettingsPage() {
  const profile = useProfile()

  return (
    <>
      <PageHeader title={texts.pages.settings.title} subtitle={texts.pages.settings.subtitle} />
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
        <ClaudeAccessSection />
        <LanguageSection />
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
          toast(texts.settings.saved)
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    )

  return (
    <Section title={texts.settings.profile} id="settings-profile">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label={texts.settings.firstName} error={errors.firstName?.message}>
            {(p) => <Input {...p} {...register('firstName')} autoComplete="given-name" />}
          </Field>
          <Field label={texts.settings.email}>
            {(p) => <Input {...p} value={user?.email ?? ''} readOnly disabled />}
          </Field>
          <Field label={texts.settings.currency} error={errors.currency?.message}>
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
          <Field
            label={`${texts.settings.followUpDays} (${texts.settings.days})`}
            error={errors.followUpDays?.message}
            help={texts.settings.followUpDaysHelp}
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
            {texts.common.save}
          </Button>
        </div>
      </form>
    </Section>
  )
}

function LanguageSection() {
  const { language } = useLanguage()
  const save = useSaveLanguage()
  return (
    <Section title={texts.language.label} id="settings-language">
      <p className="-mt-2 mb-3 text-small text-fg-secondary">{texts.language.help}</p>
      <div role="radiogroup" aria-labelledby="settings-language" className="flex flex-wrap gap-2">
        {LANGUAGES.map((value) => {
          const selected = language === value
          return (
            <button
              key={value}
              type="button"
              role="radio"
              lang={value}
              aria-checked={selected}
              disabled={save.isPending}
              onClick={() =>
                !selected &&
                save.mutate(
                  { language: value, first: false },
                  {
                    onSuccess: () => toast(texts.language.saved),
                    onError: (error) => toast.error(errorMessage(error)),
                  },
                )
              }
              className={cn(
                'touch-target inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-body-strong transition-colors disabled:cursor-default',
                selected
                  ? 'border-accent bg-accent-soft text-fg'
                  : 'border-border bg-surface text-fg-secondary hover:bg-muted hover:text-fg',
              )}
            >
              {selected && <Check className="size-4" strokeWidth={2} aria-hidden />}
              {LANGUAGE_NAMES[value]}
            </button>
          )
        })}
      </div>
    </Section>
  )
}

function ThemeSection() {
  const { theme, setTheme } = useTheme()
  return (
    <Section title={texts.theme.label} id="settings-theme">
      {/* Puces de choix : sélectionnée = fond accent-soft + bordure accent */}
      <div role="radiogroup" aria-labelledby="settings-theme" className="flex flex-wrap gap-2">
        {themeOptions.map(({ value, icon: Icon }) => {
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
              {texts.theme[value]}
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
    <Section title={texts.settings.account} id="settings-account">
      <Button
        variant="secondary"
        onClick={onSignOut}
        loading={pending}
        loadingText={texts.settings.signingOut}
      >
        <LogOut strokeWidth={1.75} aria-hidden />
        {texts.settings.signOut}
      </Button>
    </Section>
  )
}

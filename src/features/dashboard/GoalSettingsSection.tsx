import { Check } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useLocation } from 'react-router'
import { toast } from 'sonner'

import { Field } from '@/components/Field'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { currencySymbol } from '@/domain/money'
import { useProfile, useUpdateProfile } from '@/features/settings/hooks'
import { texts } from '@/i18n'
import { formatNumber, minorToInput, parseAmount } from '@/lib/format'
import { errorMessage } from '@/lib/errors'
import type { Profile } from '@/types/database'

const t = texts.goal

/** Réglages → Objectif et charges (docs/SPEC_V2.md §3.3). */
export function GoalSettingsSection() {
  const profile = useProfile()
  const { hash } = useLocation()
  const loaded = Boolean(profile.data)

  useEffect(() => {
    if (loaded && hash === '#objectif') document.getElementById('objectif')?.scrollIntoView?.()
  }, [loaded, hash])

  return (
    <section
      id="objectif"
      aria-labelledby="settings-goal"
      className="scroll-mt-4 rounded-lg border border-border bg-surface p-5 max-md:p-4"
    >
      <h2 id="settings-goal" className="text-title-2 text-fg">
        {t.settingsTitle}
      </h2>
      <p className="mt-1 mb-4 text-small text-fg-secondary">{t.settingsHelp}</p>
      {profile.data && <GoalForm key={profile.data.updated_at} profile={profile.data} />}
    </section>
  )
}

function GoalForm({ profile }: { profile: Profile }) {
  const update = useUpdateProfile()
  const currency = profile.default_currency
  const toInput = (minor: number | null) => (minor ? minorToInput(minor, currency) : '')
  const [goal, setGoal] = useState(toInput(profile.monthly_goal_minor))
  const [charges, setCharges] = useState(toInput(profile.monthly_charges_minor))
  const [days, setDays] = useState(String(profile.working_days_per_month))
  const [errors, setErrors] = useState<{ goal?: string; charges?: string; days?: string }>({})
  const [dirty, setDirty] = useState(false)

  const parse = (value: string) => (value.trim() ? parseAmount(value, currency) : null)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const goalMinor = parse(goal)
    const chargesMinor = parse(charges)
    const workingDays = Number(days)
    const next = {
      goal: goal.trim() && goalMinor === null ? t.amountInvalid : undefined,
      charges: charges.trim() && chargesMinor === null ? t.amountInvalid : undefined,
      days:
        Number.isInteger(workingDays) && workingDays >= 1 && workingDays <= 31
          ? undefined
          : t.workingDaysRange,
    }
    setErrors(next)
    if (next.goal || next.charges || next.days) return
    update.mutate(
      {
        monthly_goal_minor: goalMinor || null,
        monthly_charges_minor: chargesMinor || null,
        working_days_per_month: workingDays,
      },
      {
        onSuccess: () => toast(t.saved),
        onError: (err) => toast.error(errorMessage(err)),
      },
    )
  }

  const change = (setter: (v: string) => void) => (value: string) => {
    setter(value)
    setDirty(true)
  }
  const suffix = ` (${currencySymbol(currency)})`

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label={t.monthlyGoal + suffix} error={errors.goal}>
          {(p) => (
            <Input
              {...p}
              value={goal}
              inputMode="decimal"
              placeholder={formatNumber(6000)}
              onChange={(e) => change(setGoal)(e.target.value)}
            />
          )}
        </Field>
        <Field label={t.monthlyCharges + suffix} error={errors.charges} help={t.monthlyChargesHelp}>
          {(p) => (
            <Input
              {...p}
              value={charges}
              inputMode="decimal"
              placeholder={formatNumber(2000)}
              onChange={(e) => change(setCharges)(e.target.value)}
            />
          )}
        </Field>
        <Field label={t.workingDaysLabel} error={errors.days}>
          {(p) => (
            <Input
              {...p}
              value={days}
              type="number"
              inputMode="numeric"
              min={1}
              max={31}
              onChange={(e) => change(setDays)(e.target.value)}
            />
          )}
        </Field>
      </div>
      <div className="flex justify-end">
        <Button type="submit" loading={update.isPending} disabled={!dirty}>
          <Check strokeWidth={2} aria-hidden />
          {texts.common.save}
        </Button>
      </div>
    </form>
  )
}

import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import type { z } from 'zod'

import { Callout } from '@/components/Callout'
import { Field } from '@/components/Field'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { sendPasswordReset } from '@/data/auth'
import { texts } from '@/i18n'

import { AuthHeader, TextLink } from './AuthHeader'
import { translateAuthError } from './errors'
import { forgotSchema } from './schemas'

type Values = z.infer<typeof forgotSchema>

export function ForgotPasswordPage() {
  const t = texts.auth.forgot
  const [error, setError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(forgotSchema) })

  const onSubmit = async (values: Values) => {
    setError(null)
    try {
      await sendPasswordReset(values.email)
      setSentTo(values.email)
    } catch (err) {
      setError(translateAuthError(err))
    }
  }

  return (
    <>
      <AuthHeader title={t.title} subtitle={t.subtitle} />
      {sentTo ? (
        <Callout tone="success">{t.sent(sentTo)}</Callout>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          {error && <Callout tone="danger">{error}</Callout>}
          <Field label={texts.auth.email} error={errors.email?.message}>
            {(p) => (
              <Input
                {...p}
                {...register('email')}
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder={texts.auth.emailPlaceholder}
              />
            )}
          </Field>
          <Button
            type="submit"
            loading={isSubmitting}
            loadingText={t.submitting}
            className="w-full"
          >
            {t.submit}
          </Button>
        </form>
      )}
      <div className="mt-4">
        <TextLink to="/connexion">{t.backToLogin}</TextLink>
      </div>
    </>
  )
}

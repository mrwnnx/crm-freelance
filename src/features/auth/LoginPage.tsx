import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useLocation } from 'react-router'
import { toast } from 'sonner'
import type { z } from 'zod'

import { Callout } from '@/components/Callout'
import { Field } from '@/components/Field'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { isSpaceLoginEnabled, resendSignupEmail, signIn, startSpaceLogin } from '@/data/auth'
import { texts } from '@/i18n'

import { AuthHeader, TextLink } from './AuthHeader'
import { authErrorCode, translateAuthError } from './errors'
import { loginSchema } from './schemas'

type Values = z.infer<typeof loginSchema>

/** Connexion Space seule si elle est configurée, sinon email + mot de passe. */
export function LoginPage() {
  const location = useLocation()
  if (!isSpaceLoginEnabled()) return <EmailLogin />
  // Page demandée avant la connexion (<AuthGuard>), rouverte au retour du site Space.
  const from = (location.state as { from?: string } | null)?.from
  return (
    <>
      <AuthHeader title={texts.auth.login.title} subtitle={texts.auth.login.subtitle} />
      <Button
        type="button"
        variant="space"
        className="w-full"
        onClick={() => startSpaceLogin(from)}
      >
        {texts.auth.space.button}
      </Button>
      <p className="mt-3 text-center text-small text-fg-secondary">{texts.legal.acceptTerms}</p>
    </>
  )
}

function EmailLogin() {
  const t = texts.auth.login
  const location = useLocation()
  const [error, setError] = useState<string | null>(null)
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null)
  const [resending, setResending] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(loginSchema) })

  // Après connexion, <PublicOnly> renvoie vers la page demandée (location.state.from).
  const onSubmit = async (values: Values) => {
    setError(null)
    setUnconfirmedEmail(null)
    try {
      await signIn(values.email, values.password)
    } catch (err) {
      if (authErrorCode(err) === 'email_not_confirmed') setUnconfirmedEmail(values.email)
      else setError(translateAuthError(err))
    }
  }

  const resend = async () => {
    if (!unconfirmedEmail) return
    setResending(true)
    try {
      await resendSignupEmail(unconfirmedEmail)
      toast(texts.auth.checkEmail.resent)
    } catch (err) {
      toast.error(translateAuthError(err))
    } finally {
      setResending(false)
    }
  }

  return (
    <>
      <AuthHeader title={t.title} subtitle={t.subtitle} />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        {error && <Callout tone="danger">{error}</Callout>}
        {unconfirmedEmail && (
          <Callout
            tone="warning"
            action={
              <Button
                variant="secondary"
                size="sm"
                loading={resending}
                loadingText="…"
                onClick={resend}
              >
                {t.resend}
              </Button>
            }
          >
            {t.notConfirmed}
          </Callout>
        )}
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
        <Field label={texts.auth.password} error={errors.password?.message}>
          {(p) => (
            <Input
              {...p}
              {...register('password')}
              type="password"
              autoComplete="current-password"
            />
          )}
        </Field>
        <div>
          <TextLink to="/mot-de-passe-oublie" state={location.state}>
            {t.forgot}
          </TextLink>
        </div>
        <Button type="submit" loading={isSubmitting} loadingText={t.submitting} className="w-full">
          {t.submit}
        </Button>
      </form>
      <p className="mt-5 text-center text-small text-fg-secondary">
        {t.noAccount} <TextLink to="/inscription">{t.createAccount}</TextLink>
      </p>
    </>
  )
}

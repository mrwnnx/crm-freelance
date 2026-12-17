import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import type { z } from 'zod'

import { Callout } from '@/components/Callout'
import { Field } from '@/components/Field'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { signUp } from '@/data/auth'
import { fr } from '@/i18n/fr'

import { AuthHeader, TextLink } from './AuthHeader'
import { translateAuthError } from './errors'
import { signupSchema } from './schemas'
import { SpaceLoginButton } from './SpaceLoginButton'

type Values = z.infer<typeof signupSchema>

export function SignupPage() {
  const t = fr.auth.signup
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(signupSchema) })

  const onSubmit = async (values: Values) => {
    setError(null)
    try {
      const { needsConfirmation } = await signUp(values.firstName, values.email, values.password)
      if (needsConfirmation) navigate('/verifie-ton-email', { state: { email: values.email } })
      else navigate('/', { replace: true })
    } catch (err) {
      setError(translateAuthError(err))
    }
  }

  return (
    <>
      <AuthHeader title={t.title} subtitle={t.subtitle} />
      <SpaceLoginButton hint={fr.auth.space.signupHint} />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        {error && <Callout tone="danger">{error}</Callout>}
        <Field label={fr.auth.firstName} error={errors.firstName?.message}>
          {(p) => <Input {...p} {...register('firstName')} autoComplete="given-name" />}
        </Field>
        <Field label={fr.auth.email} error={errors.email?.message}>
          {(p) => (
            <Input
              {...p}
              {...register('email')}
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder={fr.auth.emailPlaceholder}
            />
          )}
        </Field>
        <Field
          label={fr.auth.password}
          error={errors.password?.message}
          help={fr.auth.passwordHelp}
        >
          {(p) => (
            <Input {...p} {...register('password')} type="password" autoComplete="new-password" />
          )}
        </Field>
        <Button type="submit" loading={isSubmitting} loadingText={t.submitting} className="w-full">
          {t.submit}
        </Button>
      </form>
      <p className="mt-5 text-center text-small text-fg-secondary">
        {t.alreadyRegistered} <TextLink to="/connexion">{t.login}</TextLink>
      </p>
    </>
  )
}

import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import type { z } from 'zod'

import { Callout } from '@/components/Callout'
import { Field } from '@/components/Field'
import { Spinner } from '@/components/Spinner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { updatePassword } from '@/data/auth'
import { texts } from '@/i18n'

import { AuthHeader, TextLink } from './AuthHeader'
import { useAuth } from './authContext'
import { translateAuthError } from './errors'
import { resetSchema } from './schemas'

type Values = z.infer<typeof resetSchema>

/** Ouvert depuis le lien reçu par email : Supabase crée une session de récupération. */
export function ResetPasswordPage() {
  const t = texts.auth.reset
  const { session, loading } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(resetSchema) })

  const onSubmit = async (values: Values) => {
    setError(null)
    try {
      await updatePassword(values.password)
      toast(t.done)
      navigate('/', { replace: true })
    } catch (err) {
      setError(translateAuthError(err))
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Spinner />
      </div>
    )
  }

  return (
    <>
      <AuthHeader title={t.title} subtitle={session ? t.subtitle : undefined} />
      {!session ? (
        <>
          <Callout tone="warning">{t.expired}</Callout>
          <div className="mt-4">
            <TextLink to="/mot-de-passe-oublie">{t.requestNew}</TextLink>
          </div>
        </>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          {error && <Callout tone="danger">{error}</Callout>}
          <Field label={t.password} error={errors.password?.message} help={texts.auth.passwordHelp}>
            {(p) => (
              <Input {...p} {...register('password')} type="password" autoComplete="new-password" />
            )}
          </Field>
          <Field label={t.confirm} error={errors.confirm?.message}>
            {(p) => (
              <Input {...p} {...register('confirm')} type="password" autoComplete="new-password" />
            )}
          </Field>
          <Button type="submit" loading={isSubmitting} className="w-full">
            {t.submit}
          </Button>
        </form>
      )}
    </>
  )
}

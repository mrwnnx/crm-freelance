import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'

import { Callout } from '@/components/Callout'
import { Button } from '@/components/ui/button'
import { completeSpaceLogin, startSpaceLogin } from '@/data/auth'
import { texts } from '@/i18n'
import type { SpaceLoginError } from '@/lib/spaceAuth'

import { AuthHeader, TextLink } from './AuthHeader'

/** Retour du site Space (/connexion/space?code=…&state=…). */
export function SpaceCallbackPage() {
  const t = texts.auth.space
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [error, setError] = useState<SpaceLoginError | null>(null)
  // Le code ne sert qu'une fois : on ne lance l'échange qu'une seule fois (StrictMode).
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    completeSpaceLogin({
      code: params.get('code'),
      state: params.get('state'),
      error: params.get('error'),
    })
      .then((res) => {
        if (res.error) setError(res.error)
        else navigate(res.returnTo ?? '/', { replace: true })
      })
      .catch(() => setError('unknown'))
  }, [params, navigate])

  if (!error) {
    return (
      <p role="status" className="text-body text-fg-secondary">
        {t.connecting}
      </p>
    )
  }

  return (
    <>
      <AuthHeader title={t.failedTitle} />
      <Callout tone="danger" className="mb-4">
        {t.errors[error]}
      </Callout>
      {error !== 'no_sales_access' && error !== 'email_account_exists' && (
        <Button
          type="button"
          variant="space"
          className="mb-4 w-full"
          onClick={() => startSpaceLogin()}
        >
          {t.retry}
        </Button>
      )}
      <p className="text-center">
        <TextLink to="/connexion">{t.backToLogin}</TextLink>
      </p>
    </>
  )
}

import { Check, ShieldCheck } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router'
import { toast } from 'sonner'

import { Callout } from '@/components/Callout'
import { Spinner } from '@/components/Spinner'
import { Button } from '@/components/ui/button'
import { claudeClientKind } from '@/domain/oauthConsent'
import { AuthHeader } from '@/features/auth/AuthHeader'
import { texts } from '@/i18n'
import { errorMessage } from '@/lib/errors'
import { leaveTo } from '@/lib/navigation'

import { useConsentDecision, useConsentRequest } from './hooks'

/**
 * Page d'accord OAuth (Supabase → Authentication → OAuth Server → chemin « /autoriser-claude »).
 * On ne renvoie le code d'autorisation qu'aux adresses de retour de Claude
 * (src/domain/oauthConsent.ts) : une appli inconnue qui se fait appeler « Claude » est refusée.
 */
export function ClaudeConsentPage() {
  const t = texts.claudeAccess.consent
  const [params] = useSearchParams()
  const authorizationId = params.get('authorization_id')
  const request = useConsentRequest(authorizationId)
  const decision = useConsentDecision()

  const data = request.data
  const alreadyApproved = data?.kind === 'redirect' && claudeClientKind(data.redirectUrl) !== null
  useEffect(() => {
    if (data?.kind === 'redirect' && alreadyApproved) leaveTo(data.redirectUrl)
  }, [data, alreadyApproved])

  if (!authorizationId || request.isError) {
    return <Message title={t.invalidTitle} text={t.invalid} />
  }
  if (request.isPending || alreadyApproved) {
    return (
      <div className="flex flex-col items-center gap-3 py-8" role="status">
        <Spinner />
        {alreadyApproved && <p className="text-small text-fg-secondary">{t.redirecting}</p>}
      </div>
    )
  }
  if (data?.kind !== 'consent' || claudeClientKind(data.redirectUri) === null) {
    return <Message title={t.blockedTitle} text={t.blocked} tone="danger" />
  }

  const kind = claudeClientKind(data.redirectUri)
  const decide = (approve: boolean) =>
    decision.mutate(
      { authorizationId: data.authorizationId, approve },
      {
        onSuccess: (redirectUrl) => {
          // Vérifié à nouveau : on ne suit jamais une adresse hors liste.
          if (claudeClientKind(redirectUrl) !== null) leaveTo(redirectUrl)
          else toast.error(t.blocked)
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    )

  if (decision.isSuccess) {
    return (
      <div className="flex flex-col items-center gap-3 py-8" role="status">
        <Spinner />
        <p className="text-small text-fg-secondary">{t.redirecting}</p>
      </div>
    )
  }

  return (
    <>
      <AuthHeader title={t.title} subtitle={t.subtitle(data.email)} />
      <div className="flex flex-col gap-4">
        <p className="flex items-center gap-2 text-body-strong text-fg">
          <ShieldCheck className="size-5 text-info" strokeWidth={1.75} aria-hidden />
          {kind === 'claude_code' ? t.code : t.app}
        </p>
        <div>
          <p className="mb-1.5 text-small font-medium text-fg">{t.canTitle}</p>
          <ul className="flex flex-col gap-1">
            {t.can.map((line) => (
              <li key={line} className="flex items-start gap-2 text-small text-fg-secondary">
                <Check
                  className="mt-0.5 size-4 shrink-0 text-success"
                  strokeWidth={2}
                  aria-hidden
                />
                {line}
              </li>
            ))}
          </ul>
        </div>
        <Callout tone="info">{t.never}</Callout>
        <p className="text-small text-fg-secondary">{t.revokeHint}</p>
        <div className="flex flex-col gap-2">
          <Button
            onClick={() => decide(true)}
            loading={decision.isPending && decision.variables?.approve}
            loadingText={t.approving}
            disabled={decision.isPending}
          >
            {t.approve}
          </Button>
          <Button variant="secondary" onClick={() => decide(false)} disabled={decision.isPending}>
            {t.deny}
          </Button>
        </div>
      </div>
    </>
  )
}

function Message({
  title,
  text,
  tone = 'warning',
}: {
  title: string
  text: string
  tone?: 'warning' | 'danger'
}) {
  return (
    <>
      <AuthHeader title={title} />
      <Callout tone={tone}>{text}</Callout>
      <Link
        to="/"
        className="mt-5 inline-block rounded-sm text-small font-medium text-fg underline underline-offset-2"
      >
        {texts.claudeAccess.consent.backHome}
      </Link>
    </>
  )
}

import { Mail } from 'lucide-react'
import { useState } from 'react'
import { useLocation } from 'react-router'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { resendSignupEmail } from '@/data/auth'
import { texts } from '@/i18n'

import { TextLink } from './AuthHeader'
import { translateAuthError } from './errors'

export function CheckEmailPage() {
  const t = texts.auth.checkEmail
  const email = (useLocation().state as { email?: string } | null)?.email
  const [sending, setSending] = useState(false)

  const resend = async () => {
    if (!email) return
    setSending(true)
    try {
      await resendSignupEmail(email)
      toast(t.resent)
    } catch (err) {
      toast.error(translateAuthError(err))
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <span className="mb-4 flex size-9 items-center justify-center rounded-full bg-info-soft text-info">
        <Mail className="size-4" strokeWidth={1.75} aria-hidden />
      </span>
      <h1 className="text-title-1 text-fg">{t.title}</h1>
      <p className="mt-1 text-small text-fg-secondary">
        {email ? t.sentTo(email) : t.sentGeneric} {t.hint}
      </p>
      {email && (
        <Button
          variant="secondary"
          className="mt-5 w-full"
          loading={sending}
          loadingText={t.resending}
          onClick={resend}
        >
          {t.resend}
        </Button>
      )}
      <div className="mt-4">
        {email ? (
          <TextLink to="/inscription">{t.changeEmail}</TextLink>
        ) : (
          <TextLink to="/connexion">{t.backToLogin}</TextLink>
        )}
      </div>
    </>
  )
}

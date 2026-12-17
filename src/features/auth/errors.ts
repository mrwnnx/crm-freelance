import { m, type Messages } from '@/i18n'
import { errorMessage } from '@/lib/errors'

type AuthErrorKey = keyof Messages['auth']['errors']

const byCode: Record<string, AuthErrorKey> = {
  invalid_credentials: 'invalidCredentials',
  email_not_confirmed: 'emailNotConfirmed',
  user_already_exists: 'userExists',
  email_exists: 'userExists',
  weak_password: 'weakPassword',
  over_email_send_rate_limit: 'rateLimit',
  over_request_rate_limit: 'rateLimit',
  same_password: 'samePassword',
  email_address_invalid: 'invalidEmail',
  validation_failed: 'invalidEmail',
  signup_disabled: 'signupDisabled',
}

export function authErrorCode(error: unknown): string | undefined {
  if (error && typeof error === 'object' && 'code' in error && typeof error.code === 'string') {
    return error.code
  }
  return undefined
}

/** Traduit une erreur Supabase Auth dans la langue de l'interface. */
export function translateAuthError(error: unknown): string {
  const code = authErrorCode(error)
  const key = code ? byCode[code] : undefined
  if (key) return m.auth.errors[key]
  if (error instanceof Error && /invalid login credentials/i.test(error.message)) {
    return m.auth.errors.invalidCredentials
  }
  if (error && typeof error === 'object' && 'status' in error && error.status === 429) {
    return m.auth.errors.rateLimit
  }
  return errorMessage(error)
}

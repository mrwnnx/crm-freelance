import { texts } from '@/i18n'
import { errorMessage } from '@/lib/errors'

type AuthErrorKey = keyof typeof texts.auth.errors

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

/** Traduit une erreur Supabase Auth dans la langue active. */
export function translateAuthError(error: unknown): string {
  const code = authErrorCode(error)
  const key = code ? byCode[code] : undefined
  if (key) return texts.auth.errors[key]
  if (error instanceof Error && /invalid login credentials/i.test(error.message)) {
    return texts.auth.errors.invalidCredentials
  }
  if (error && typeof error === 'object' && 'status' in error && error.status === 429) {
    return texts.auth.errors.rateLimit
  }
  return errorMessage(error)
}

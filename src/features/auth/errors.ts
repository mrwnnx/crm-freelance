import { fr } from '@/i18n/fr'
import { errorMessage } from '@/lib/errors'

const byCode: Record<string, string> = {
  invalid_credentials: fr.auth.errors.invalidCredentials,
  email_not_confirmed: fr.auth.errors.emailNotConfirmed,
  user_already_exists: fr.auth.errors.userExists,
  email_exists: fr.auth.errors.userExists,
  weak_password: fr.auth.errors.weakPassword,
  over_email_send_rate_limit: fr.auth.errors.rateLimit,
  over_request_rate_limit: fr.auth.errors.rateLimit,
  same_password: fr.auth.errors.samePassword,
  email_address_invalid: fr.auth.errors.invalidEmail,
  validation_failed: fr.auth.errors.invalidEmail,
  signup_disabled: fr.auth.errors.signupDisabled,
}

export function authErrorCode(error: unknown): string | undefined {
  if (error && typeof error === 'object' && 'code' in error && typeof error.code === 'string') {
    return error.code
  }
  return undefined
}

/** Traduit une erreur Supabase Auth en français. */
export function translateAuthError(error: unknown): string {
  const code = authErrorCode(error)
  if (code && byCode[code]) return byCode[code]
  if (error instanceof Error && /invalid login credentials/i.test(error.message)) {
    return fr.auth.errors.invalidCredentials
  }
  if (error && typeof error === 'object' && 'status' in error && error.status === 429) {
    return fr.auth.errors.rateLimit
  }
  return errorMessage(error)
}

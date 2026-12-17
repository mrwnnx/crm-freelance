import { texts } from '@/i18n'

/** Vrai si l'erreur ressemble à une coupure réseau. */
export function isNetworkError(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  return (
    error.name === 'AuthRetryableFetchError' ||
    (error.name === 'TypeError' && /fetch|network/i.test(error.message))
  )
}

/** Message français générique pour un toast d'erreur. */
export function errorMessage(error: unknown): string {
  return isNetworkError(error) ? texts.common.networkError : texts.common.genericError
}

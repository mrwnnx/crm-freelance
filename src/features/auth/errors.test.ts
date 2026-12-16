import { authErrorCode, translateAuthError } from './errors'

const withCode = (code: string) => Object.assign(new Error(code), { code })

describe('translateAuthError', () => {
  it('translates known Supabase codes', () => {
    expect(translateAuthError(withCode('invalid_credentials'))).toBe(
      'Email ou mot de passe incorrect.',
    )
    expect(translateAuthError(withCode('email_not_confirmed'))).toMatch(/pas encore confirmé/)
    expect(translateAuthError(withCode('user_already_exists'))).toMatch(/existe déjà/)
    expect(translateAuthError(withCode('over_email_send_rate_limit'))).toMatch(/Trop de tentatives/)
  })

  it('falls back on the message and status', () => {
    expect(translateAuthError(new Error('Invalid login credentials'))).toMatch(/incorrect/)
    expect(translateAuthError(Object.assign(new Error('x'), { status: 429 }))).toMatch(/Trop/)
  })

  it('detects network errors', () => {
    const err = new TypeError('Failed to fetch')
    expect(translateAuthError(err)).toMatch(/Connexion impossible/)
  })

  it('uses a generic message otherwise', () => {
    expect(translateAuthError('boom')).toBe('Une erreur est survenue. Réessaie.')
    expect(authErrorCode({ code: 42 })).toBeUndefined()
  })
})

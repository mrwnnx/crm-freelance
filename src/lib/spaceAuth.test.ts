import { buildSpaceAuthorizeUrl, safeReturnPath, toSpaceLoginError } from './spaceAuth'

describe('buildSpaceAuthorizeUrl', () => {
  it('builds the WP OAuth Server authorize URL', () => {
    const url = new URL(
      buildSpaceAuthorizeUrl({
        spaceUrl: 'https://space.academy/',
        clientId: 'abc',
        redirectUri: 'https://crm.example/connexion/space',
        state: 'xyz',
      }),
    )
    expect(url.origin + url.pathname).toBe('https://space.academy/')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      oauth: 'authorize',
      response_type: 'code',
      client_id: 'abc',
      redirect_uri: 'https://crm.example/connexion/space',
      state: 'xyz',
    })
  })
})

describe('toSpaceLoginError', () => {
  it('keeps known codes and maps the rest to unknown', () => {
    expect(toSpaceLoginError('no_sales_access')).toBe('no_sales_access')
    expect(toSpaceLoginError('access_denied')).toBe('access_denied')
    expect(toSpaceLoginError('boom')).toBe('unknown')
    expect(toSpaceLoginError(undefined)).toBe('unknown')
  })
})

describe('safeReturnPath', () => {
  it('keeps an internal path', () => {
    expect(safeReturnPath('/autoriser-claude?authorization_id=a1')).toBe(
      '/autoriser-claude?authorization_id=a1',
    )
    expect(safeReturnPath('/contacts/1')).toBe('/contacts/1')
  })
  it.each([
    undefined,
    42,
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    '/a\nb',
    '/',
    '/connexion',
    '/connexion/space',
    'contacts',
  ])('refuses %s', (value) => {
    expect(safeReturnPath(value)).toBeNull()
  })
})

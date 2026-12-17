import { buildSpaceAuthorizeUrl, toSpaceLoginError } from './spaceAuth'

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

import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as auth from '@/data/auth'
import * as profile from '@/data/profile'
import { fakeSession, TEST_USER_ID } from '@/test/session'
import { renderApp } from '@/test/renderApp'

vi.mock('@/data/auth')
vi.mock('@/data/profile')

function signedIn(on: boolean) {
  vi.mocked(auth.getSession).mockResolvedValue(on ? fakeSession() : null)
  vi.mocked(auth.onAuthStateChange).mockReturnValue(() => {})
  vi.mocked(profile.getProfile).mockResolvedValue({
    id: TEST_USER_ID,
    first_name: 'Sarra',
    default_currency: 'TND',
    default_country_code: '216',
    follow_up_default_days: 3,
    created_at: '',
    updated_at: '',
  })
}

describe('routes (connecté)', () => {
  beforeEach(() => signedIn(true))

  it.each([
    ['/contacts/123', 'Fiche contact'],
    ['/opportunites/123', 'Fiche opportunité'],
    ['/reglages', 'Réglages'],
    ['/nimporte-quoi', 'Page introuvable'],
  ])('%s shows the title "%s"', async (path, title) => {
    renderApp(path)
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument()
  })

  it('marks the current section in the navigation', async () => {
    renderApp('/contacts/1')
    await screen.findByRole('heading', { level: 1 })
    for (const nav of screen.getAllByRole('navigation', { name: 'Navigation principale' })) {
      expect(within(nav).getByRole('link', { name: /Contacts/ })).toHaveAttribute(
        'aria-current',
        'page',
      )
    }
  })

  it('shows the first name and email in the sidebar', async () => {
    renderApp('/reglages')
    expect(await screen.findByRole('link', { name: 'Mon compte : Sarra' })).toHaveTextContent(
      'sarra@exemple.tn',
    )
  })

  it('sends a signed-in user away from the login page', async () => {
    const { router } = renderApp('/connexion')
    await screen.findByRole('heading', { level: 1 })
    expect(router.state.location.pathname).toBe('/')
  })

  it('switches to the dark theme from the settings', async () => {
    renderApp('/reglages')
    await userEvent.click(await screen.findByRole('radio', { name: 'Sombre' }))
    expect(document.documentElement).toHaveClass('dark')
    expect(localStorage.getItem('crm-theme')).toBe('dark')

    await userEvent.click(screen.getByRole('radio', { name: 'Système' }))
    expect(document.documentElement).not.toHaveClass('dark')
    expect(localStorage.getItem('crm-theme')).toBeNull()
  })

  it('opens the add sheet from the floating button', async () => {
    renderApp('/reglages')
    await userEvent.click(await screen.findByRole('button', { name: 'Ajouter' }))
    expect(await screen.findByRole('dialog', { name: 'Ajouter' })).toBeInTheDocument()
  })

  it('signs out from the settings', async () => {
    vi.mocked(auth.signOut).mockResolvedValue()
    renderApp('/reglages')
    await userEvent.click(await screen.findByRole('button', { name: 'Se déconnecter' }))
    expect(auth.signOut).toHaveBeenCalled()
  })

  it('saves the profile', async () => {
    vi.mocked(profile.updateProfile).mockImplementation(
      async (_id, patch) =>
        ({
          ...(await profile.getProfile()),
          ...patch,
        }) as never,
    )
    renderApp('/reglages')
    const firstName = await screen.findByLabelText('Prénom')
    await userEvent.clear(firstName)
    await userEvent.type(firstName, 'Nour')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(profile.updateProfile).toHaveBeenCalledWith(TEST_USER_ID, {
      first_name: 'Nour',
      default_currency: 'TND',
      follow_up_default_days: 3,
    })
  })
})

describe('routes (visiteur)', () => {
  beforeEach(() => signedIn(false))

  it.each([
    ['/connexion', 'Connexion'],
    ['/inscription', 'Créer ton compte'],
    ['/verifie-ton-email', 'Vérifie ta boîte mail'],
    ['/mot-de-passe-oublie', 'Mot de passe oublié'],
    ['/nouveau-mot-de-passe', 'Nouveau mot de passe'],
  ])('%s shows the title "%s"', async (path, title) => {
    renderApp(path)
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument()
  })

  it('redirects to login, then back to the requested page', async () => {
    const { router } = renderApp('/contacts/42')
    await screen.findByRole('heading', { level: 1, name: 'Connexion' })
    expect(router.state.location.pathname).toBe('/connexion')
    expect(router.state.location.state).toEqual({ from: '/contacts/42' })
  })
})

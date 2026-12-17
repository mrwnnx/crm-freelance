import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as auth from '@/data/auth'
import { db } from '@/test/fakeDb'
import { renderApp } from '@/test/renderApp'
import { fakeSession } from '@/test/session'

const pages: [string, string][] = [
  ['/conditions-utilisation', 'Conditions d’utilisation'],
  ['/confidentialite', 'Politique de confidentialité'],
  ['/mentions-legales', 'Mentions légales'],
]

describe('pages légales', () => {
  it.each(pages)('%s is readable without an account', async (path, title) => {
    db.session = null
    const { router } = renderApp(path)
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(path)
  })

  it.each(pages)('%s stays readable once signed in', async (path, title) => {
    db.session = fakeSession()
    const { router } = renderApp(path)
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(path)
  })

  it('identifies the publisher in the legal notice', async () => {
    db.session = null
    renderApp('/mentions-legales')
    await screen.findByRole('heading', { level: 1 })
    expect(screen.getByRole('main')).toHaveTextContent(/ETIKKS LAB.*1692156A/)
  })

  it('links the legal pages and credits Space Academy on the login page', async () => {
    db.session = null
    vi.mocked(auth.isSpaceLoginEnabled).mockReturnValue(true)
    const { router } = renderApp('/connexion')
    const footer = await screen.findByRole('contentinfo')
    expect(footer).toHaveTextContent('Créé et offert par Space Academy')
    expect(
      screen.getByText('En te connectant, tu acceptes les conditions d’utilisation.'),
    ).toBeInTheDocument()
    for (const [path, title] of pages) {
      expect(within(footer).getByRole('link', { name: title })).toHaveAttribute('href', path)
    }
    await userEvent.click(within(footer).getByRole('link', { name: 'Mentions légales' }))
    expect(router.state.location.pathname).toBe('/mentions-legales')
  })

  it('links the legal pages from the settings', async () => {
    db.session = fakeSession()
    renderApp('/reglages')
    for (const [path, title] of pages) {
      expect(await screen.findByRole('link', { name: title })).toHaveAttribute('href', path)
    }
  })
})

import { QueryClient } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'

import { Providers } from './providers'
import { routes } from './routes'

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <Providers queryClient={new QueryClient()}>
      <RouterProvider router={router} />
    </Providers>,
  )
  return router
}

describe('routes', () => {
  it.each([
    ['/connexion', 'Connexion'],
    ['/inscription', 'Créer un compte'],
    ['/verifie-ton-email', 'Vérifie ta boîte mail'],
    ['/mot-de-passe-oublie', 'Mot de passe oublié'],
    ['/nouveau-mot-de-passe', 'Nouveau mot de passe'],
    ['/', 'Aujourd’hui'],
    ['/pipeline', 'Pipeline'],
    ['/contacts', 'Contacts'],
    ['/contacts/123', 'Fiche contact'],
    ['/opportunites/123', 'Fiche opportunité'],
    ['/reglages', 'Réglages'],
    ['/nimporte-quoi', 'Page introuvable'],
  ])('%s shows the title "%s"', (path, title) => {
    renderAt(path)
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument()
  })

  it('marks the current section in the navigation', () => {
    renderAt('/contacts/1')
    for (const nav of screen.getAllByRole('navigation', { name: 'Navigation principale' })) {
      expect(within(nav).getByRole('link', { name: /Contacts/ })).toHaveAttribute(
        'aria-current',
        'page',
      )
    }
  })

  it('navigates with the tab bar', async () => {
    const router = renderAt('/')
    const tabBar = screen.getAllByRole('navigation', { name: 'Navigation principale' }).at(-1)
    if (!tabBar) throw new Error('tab bar missing')
    await userEvent.click(within(tabBar).getByRole('link', { name: /Pipeline/ }))
    expect(router.state.location.pathname).toBe('/pipeline')
    expect(screen.getByRole('heading', { level: 1, name: 'Pipeline' })).toBeInTheDocument()
  })

  it('switches to the dark theme from the settings', async () => {
    renderAt('/reglages')
    await userEvent.click(screen.getByRole('radio', { name: 'Sombre' }))
    expect(document.documentElement).toHaveClass('dark')
    expect(localStorage.getItem('crm-theme')).toBe('dark')

    await userEvent.click(screen.getByRole('radio', { name: 'Système' }))
    expect(document.documentElement).not.toHaveClass('dark')
    expect(localStorage.getItem('crm-theme')).toBeNull()
  })

  it('opens the add sheet from the floating button', async () => {
    renderAt('/')
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter' }))
    expect(await screen.findByRole('dialog', { name: 'Ajouter' })).toBeInTheDocument()
  })
})

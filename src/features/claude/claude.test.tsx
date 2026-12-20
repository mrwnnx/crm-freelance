import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as auth from '@/data/auth'
import * as oauth from '@/data/oauth'
import { leaveTo } from '@/lib/navigation'
import { db } from '@/test/fakeDb'
import { renderApp } from '@/test/renderApp'

const CALLBACK = 'https://claude.ai/api/mcp/auth_callback'

function consent(redirectUri = CALLBACK) {
  db.consent = {
    kind: 'consent',
    authorizationId: 'auth-1',
    clientId: 'client-1',
    clientName: 'Claude',
    redirectUri,
    email: 'sarra@exemple.tn',
  }
}

describe('ClaudeConsentPage', () => {
  it('asks the signed-out visitor to log in, keeping the request', async () => {
    db.session = null
    renderApp('/autoriser-claude?authorization_id=auth-1')
    expect(await screen.findByRole('heading', { name: 'Connexion' })).toBeInTheDocument()
  })

  it('shows what Claude can do and sends the code back to Claude', async () => {
    consent()
    renderApp('/autoriser-claude?authorization_id=auth-1')
    expect(
      await screen.findByRole('heading', { name: 'Connecter Claude à ton CRM' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Connecté en tant que sarra@exemple.tn.')).toBeInTheDocument()
    expect(screen.getByText(/ne pourra jamais rien supprimer/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Autoriser' }))
    await vi.waitFor(() => expect(leaveTo).toHaveBeenCalledWith(`${CALLBACK}?code=c&state=s`))
    expect(oauth.approveConsent).toHaveBeenCalledWith('auth-1')
  })

  it('lets the user decline', async () => {
    consent('http://localhost:33418/callback')
    renderApp('/autoriser-claude?authorization_id=auth-1')
    expect(await screen.findByText('Claude Code sur ton ordinateur')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Refuser' }))
    await vi.waitFor(() => expect(oauth.denyConsent).toHaveBeenCalledWith('auth-1'))
    expect(oauth.approveConsent).not.toHaveBeenCalled()
  })

  it('refuses a request that does not come from Claude', async () => {
    consent('https://evil.example/callback')
    renderApp('/autoriser-claude?authorization_id=auth-1')
    expect(await screen.findByRole('heading', { name: 'Demande refusée' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Autoriser' })).not.toBeInTheDocument()
    expect(oauth.approveConsent).not.toHaveBeenCalled()
  })

  it('never follows an approval redirect outside the allowlist', async () => {
    consent()
    vi.mocked(oauth.approveConsent).mockResolvedValue('https://evil.example/?code=c')
    renderApp('/autoriser-claude?authorization_id=auth-1')
    await userEvent.click(await screen.findByRole('button', { name: 'Autoriser' }))
    await vi.waitFor(() => expect(oauth.approveConsent).toHaveBeenCalled())
    expect(leaveTo).not.toHaveBeenCalled()
  })

  it('goes straight back to Claude when already approved', async () => {
    db.consent = { kind: 'redirect', redirectUrl: `${CALLBACK}?code=c` }
    renderApp('/autoriser-claude?authorization_id=auth-1')
    await vi.waitFor(() => expect(leaveTo).toHaveBeenCalledWith(`${CALLBACK}?code=c`))
  })

  it('blocks an already-approved redirect outside the allowlist', async () => {
    db.consent = { kind: 'redirect', redirectUrl: 'https://evil.example/?code=c' }
    renderApp('/autoriser-claude?authorization_id=auth-1')
    expect(await screen.findByRole('heading', { name: 'Demande refusée' })).toBeInTheDocument()
    expect(leaveTo).not.toHaveBeenCalled()
  })

  it('explains an invalid or missing link', async () => {
    renderApp('/autoriser-claude?authorization_id=nope')
    expect(
      await screen.findByRole('heading', { name: 'Lien invalide ou expiré' }),
    ).toBeInTheDocument()
    renderApp('/autoriser-claude')
    expect(
      (await screen.findAllByRole('heading', { name: 'Lien invalide ou expiré' })).length,
    ).toBeGreaterThan(0)
  })

  it('keeps the consent page as the Space login return path', async () => {
    db.session = null
    vi.mocked(auth.isSpaceLoginEnabled).mockReturnValue(true)
    renderApp('/autoriser-claude?authorization_id=auth-1')
    await userEvent.click(await screen.findByRole('button', { name: /Space/ }))
    expect(auth.startSpaceLogin).toHaveBeenCalledWith('/autoriser-claude?authorization_id=auth-1')
  })
})

describe('ClaudeAccessSection', () => {
  it('shows the connector address and copies it', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    renderApp('/reglages')
    const field = await screen.findByLabelText('Adresse du connecteur')
    const url = `${window.location.origin}/api/mcp`
    expect(field).toHaveValue(url)
    await userEvent.click(screen.getByRole('button', { name: 'Copier' }))
    expect(writeText).toHaveBeenCalledWith(url)
    expect(await screen.findByText('Adresse copiée.')).toBeInTheDocument()
  })

  it('says when the copy fails', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'))
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    renderApp('/reglages')
    await userEvent.click(await screen.findByRole('button', { name: 'Copier' }))
    expect(
      await screen.findByText('Copie impossible : sélectionne l’adresse et copie-la.'),
    ).toBeInTheDocument()
  })

  it('says when Claude is not connected', async () => {
    renderApp('/reglages')
    expect(await screen.findByText('Aucune connexion à Claude pour l’instant.')).toBeInTheDocument()
  })

  it('revokes an access after confirmation', async () => {
    db.claudeGrants = [
      { clientId: 'client-1', clientName: 'Claude', grantedAt: '2026-12-18T10:00:00Z' },
    ]
    renderApp('/reglages')
    const section = await screen.findByRole('region', { name: 'Connexion à Claude' })
    expect(await within(section).findByText('Claude')).toBeInTheDocument()
    await userEvent.click(within(section).getByRole('button', { name: 'Révoquer' }))
    const dialog = await screen.findByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Révoquer' }))
    expect(await screen.findByText('Accès révoqué.')).toBeInTheDocument()
    expect(oauth.revokeClaudeGrant).toHaveBeenCalledWith('client-1')
    expect(
      await within(section).findByText('Aucune connexion à Claude pour l’instant.'),
    ).toBeInTheDocument()
  })
})

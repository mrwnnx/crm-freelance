import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as auth from '@/data/auth'
import { db } from '@/test/fakeDb'
import { fakeSession } from '@/test/session'
import { renderApp } from '@/test/renderApp'

beforeEach(() => {
  db.session = null
})

describe('LoginPage', () => {
  it('validates the fields', async () => {
    renderApp('/connexion')
    await userEvent.click(await screen.findByRole('button', { name: 'Se connecter' }))
    expect(await screen.findByText('Entre une adresse email valide.')).toBeInTheDocument()
    expect(screen.getByText('Ce champ est obligatoire.')).toBeInTheDocument()
    expect(auth.signIn).not.toHaveBeenCalled()
  })

  it('shows a French error for wrong credentials', async () => {
    vi.mocked(auth.signIn).mockRejectedValue(
      Object.assign(new Error('Invalid login credentials'), { code: 'invalid_credentials' }),
    )
    renderApp('/connexion')
    await userEvent.type(await screen.findByLabelText('Email'), 'a@b.tn')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'secret123')
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }))
    expect(await screen.findByText('Email ou mot de passe incorrect.')).toBeInTheDocument()
    expect(auth.signIn).toHaveBeenCalledWith('a@b.tn', 'secret123')
  })

  it('offers to resend the email when not confirmed', async () => {
    vi.mocked(auth.signIn).mockRejectedValue(
      Object.assign(new Error('Email not confirmed'), { code: 'email_not_confirmed' }),
    )
    renderApp('/connexion')
    await userEvent.type(await screen.findByLabelText('Email'), 'a@b.tn')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'secret123')
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Renvoyer l’email' }))
    expect(auth.resendSignupEmail).toHaveBeenCalledWith('a@b.tn')
  })
})

describe('SignupPage', () => {
  it('requires 8 characters', async () => {
    renderApp('/inscription')
    await userEvent.type(await screen.findByLabelText('Prénom'), 'Sarra')
    await userEvent.type(screen.getByLabelText('Email'), 'sarra@exemple.tn')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'court')
    await userEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }))
    expect(
      await screen.findByText('Le mot de passe doit faire au moins 8 caractères.'),
    ).toBeInTheDocument()
  })

  it('goes to "check your email" after signing up', async () => {
    const { router } = renderApp('/inscription')
    await userEvent.type(await screen.findByLabelText('Prénom'), 'Sarra')
    await userEvent.type(screen.getByLabelText('Email'), 'sarra@exemple.tn')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'motdepasse')
    await userEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }))
    expect(
      await screen.findByText(/On a envoyé un lien de confirmation à sarra@exemple.tn/),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/verifie-ton-email')
    expect(auth.signUp).toHaveBeenCalledWith('Sarra', 'sarra@exemple.tn', 'motdepasse')
  })

  it('opens the app directly when the project does not ask to confirm the email', async () => {
    vi.mocked(auth.signUp).mockImplementationOnce(async () => {
      const session = fakeSession()
      db.session = session
      const listener = vi.mocked(auth.onAuthStateChange).mock.lastCall?.[0]
      listener?.('SIGNED_IN', session)
      return { needsConfirmation: false }
    })
    const { router } = renderApp('/inscription')
    await userEvent.type(await screen.findByLabelText('Prénom'), 'Sarra')
    await userEvent.type(screen.getByLabelText('Email'), 'sarra@exemple.tn')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'motdepasse')
    await userEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }))
    expect(await screen.findByRole('heading', { name: /Bonjour/ })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })
})

describe('ForgotPasswordPage', () => {
  it('confirms the link was sent', async () => {
    renderApp('/mot-de-passe-oublie')
    await userEvent.type(await screen.findByLabelText('Email'), 'a@b.tn')
    await userEvent.click(screen.getByRole('button', { name: 'Envoyer le lien' }))
    expect(await screen.findByText(/Si un compte existe pour a@b.tn/)).toBeInTheDocument()
  })
})

describe('ResetPasswordPage', () => {
  it('says the link expired without a recovery session', async () => {
    renderApp('/nouveau-mot-de-passe')
    expect(await screen.findByText(/Ce lien a expiré/)).toBeInTheDocument()
  })
})

describe('Space login', () => {
  it('hides the Space button when not configured', async () => {
    renderApp('/connexion')
    await screen.findByRole('button', { name: 'Se connecter' })
    expect(
      screen.queryByRole('button', { name: 'Se connecter avec mon compte Space' }),
    ).not.toBeInTheDocument()
  })

  it('shows only the Space button when Space login is configured', async () => {
    vi.mocked(auth.isSpaceLoginEnabled).mockReturnValue(true)
    renderApp('/connexion')
    await screen.findByRole('button', { name: 'Se connecter avec mon compte Space' })
    expect(screen.queryByLabelText('Email')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Mot de passe')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Se connecter' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Créer un compte' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Mot de passe oublié ?' })).not.toBeInTheDocument()
  })

  it.each(['/inscription', '/verifie-ton-email', '/mot-de-passe-oublie', '/nouveau-mot-de-passe'])(
    '%s goes back to the login page when Space login is configured',
    async (path) => {
      vi.mocked(auth.isSpaceLoginEnabled).mockReturnValue(true)
      const { router } = renderApp(path)
      await screen.findByRole('button', { name: 'Se connecter avec mon compte Space' })
      expect(router.state.location.pathname).toBe('/connexion')
    },
  )

  it('starts the Space login from the login page', async () => {
    vi.mocked(auth.isSpaceLoginEnabled).mockReturnValue(true)
    renderApp('/connexion')
    await userEvent.click(
      await screen.findByRole('button', { name: 'Se connecter avec mon compte Space' }),
    )
    expect(auth.startSpaceLogin).toHaveBeenCalled()
  })

  it('opens the app after a successful callback', async () => {
    vi.mocked(auth.completeSpaceLogin).mockImplementation(async () => {
      const session = fakeSession()
      db.session = session
      vi.mocked(auth.onAuthStateChange).mock.lastCall?.[0]('SIGNED_IN', session)
      return { error: null }
    })
    const { router } = renderApp('/connexion/space?code=abc&state=xyz')
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(auth.completeSpaceLogin).toHaveBeenCalledTimes(1)
    expect(auth.completeSpaceLogin).toHaveBeenCalledWith({
      code: 'abc',
      state: 'xyz',
      error: null,
    })
  })

  it('reopens the page asked before the Space login', async () => {
    vi.mocked(auth.completeSpaceLogin).mockImplementation(async () => {
      const session = fakeSession()
      db.session = session
      vi.mocked(auth.onAuthStateChange).mock.lastCall?.[0]('SIGNED_IN', session)
      return { error: null, returnTo: '/autoriser-claude?authorization_id=a1' }
    })
    const { router } = renderApp('/connexion/space?code=abc&state=xyz')
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/autoriser-claude'))
    expect(router.state.location.search).toBe('?authorization_id=a1')
  })

  it('does not mention a password when the email already has a CRM account', async () => {
    vi.mocked(auth.completeSpaceLogin).mockResolvedValue({ error: 'email_account_exists' })
    renderApp('/connexion/space?code=abc&state=xyz')
    expect(await screen.findByText(/Un compte CRM existe déjà avec cet email/)).toBeInTheDocument()
    expect(screen.queryByText(/mot de passe/)).not.toBeInTheDocument()
  })

  it('explains when the Space account has no Sales course', async () => {
    vi.mocked(auth.completeSpaceLogin).mockResolvedValue({ error: 'no_sales_access' })
    renderApp('/connexion/space?code=abc&state=xyz')
    expect(await screen.findByText(/n’a pas encore accès à un cours Sales/)).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Réessayer avec mon compte Space' }),
    ).not.toBeInTheDocument()
  })
})

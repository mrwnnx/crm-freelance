import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { ar } from '@/i18n/ar'
import { en } from '@/i18n/en'
import { fr } from '@/i18n/fr'
import { LANGUAGE_STORAGE_KEY } from '@/i18n'
import { db, seedContact } from '@/test/fakeDb'
import { renderApp } from '@/test/renderApp'

function browserLanguages(languages: string[]) {
  vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(languages)
}

describe('langue à la première connexion', () => {
  it('asks once, then translates the untouched defaults', async () => {
    db.profile.language = null
    // Étapes : « Premier échange » jamais modifiée, « Devis envoyé » renommée par l'utilisateur.
    const renamed = db.stages.find((s) => s.name === 'Devis envoyé')!
    renamed.name = 'Proposition'
    // Modèles : un modèle par défaut intact, un autre modifié.
    const intact = db.templates[0]!
    Object.assign(intact, { channel: 'whatsapp', ...fr.defaults.templates.quoteWhatsapp })
    const edited = db.templates[1]!
    Object.assign(edited, {
      channel: 'whatsapp',
      ...fr.defaults.templates.silenceWhatsapp,
      body: 'Mon propre texte {{prenom}}',
    })
    seedContact({ name: 'Société Générale', notes: 'Rappeler après les fêtes' })

    renderApp('/')
    const dialog = await screen.findByRole('dialog', { name: 'Choisis ta langue' })
    // Pas de croix : il faut choisir.
    expect(within(dialog).queryByRole('button', { name: 'Fermer' })).not.toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(screen.getByRole('dialog', { name: 'Choisis ta langue' })).toBeInTheDocument()

    await userEvent.click(within(dialog).getByRole('button', { name: 'English' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await screen.findByRole('heading', { level: 1, name: /Hello/ })).toBeInTheDocument()
    expect(db.profile.language).toBe('en')
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en')
    expect(document.documentElement.lang).toBe('en')

    expect(db.stages.map((s) => s.name)).toEqual([
      'Prospect',
      'First call',
      'Proposition',
      'Negotiation',
      'Won',
      'Lost',
    ])
    expect(intact).toMatchObject({
      name: en.defaults.templates.quoteWhatsapp.name,
      body: en.defaults.templates.quoteWhatsapp.body,
    })
    expect(edited).toMatchObject({
      name: 'Relance après un silence',
      body: 'Mon propre texte {{prenom}}',
    })
    // Les données de l'utilisateur ne sont jamais traduites.
    expect(db.contacts[0]).toMatchObject({
      name: 'Société Générale',
      notes: 'Rappeler après les fêtes',
    })
  })

  it('keeps French defaults in French when French is chosen', async () => {
    db.profile.language = null
    renderApp('/')
    const dialog = await screen.findByRole('dialog', { name: 'Choisis ta langue' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Français' }))
    await waitFor(() => expect(db.profile.language).toBe('fr'))
    expect(db.stages[1]?.name).toBe('Premier échange')
    expect(await screen.findByRole('heading', { level: 1, name: /Bonjour/ })).toBeInTheDocument()
  })

  it('switches to Arabic, right to left', async () => {
    db.profile.language = null
    renderApp('/')
    const dialog = await screen.findByRole('dialog', { name: 'Choisis ta langue' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'العربية' }))
    await waitFor(() => expect(db.profile.language).toBe('ar'))
    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(db.stages[1]?.name).toBe(ar.defaults.stages.firstContact)
    expect(
      await screen.findByRole('heading', { level: 1, name: new RegExp(ar.today.greeting('')) }),
    ).toBeInTheDocument()
  })

  it('does not ask again once the language is chosen', async () => {
    db.profile.language = 'en'
    renderApp('/')
    expect(await screen.findByRole('heading', { level: 1, name: /Hello/ })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getAllByRole('navigation', { name: 'Main navigation' }).length).toBeGreaterThan(0)
  })
})

describe('langue dans les Réglages', () => {
  it('switches the whole interface, without translating the stages again', async () => {
    renderApp('/reglages')
    const region = await screen.findByRole('region', { name: 'Langue' })
    expect(within(region).getByRole('radio', { name: 'Français' })).toBeChecked()

    await userEvent.click(within(region).getByRole('radio', { name: 'English' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument()
    expect(await screen.findByText('Language saved.')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'English' })).toBeChecked()
    expect(screen.getAllByRole('link', { name: 'Today' }).length).toBeGreaterThan(0)
    expect(db.profile.language).toBe('en')
    expect(db.stages[1]?.name).toBe('Premier échange')

    await userEvent.click(screen.getByRole('radio', { name: 'Français' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Réglages' })).toBeInTheDocument()
    expect(db.profile.language).toBe('fr')
  })

  it('formats dates and amounts in the chosen language', async () => {
    db.profile.language = 'en'
    renderApp('/reglages')
    const goal = await screen.findByRole('region', { name: 'Goal and expenses' })
    await userEvent.type(within(goal).getByLabelText(/Monthly goal/), '6,000')
    await userEvent.type(within(goal).getByLabelText(/Monthly expenses/), '1500.5')
    await userEvent.click(within(goal).getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(db.profile.monthly_goal_minor).toBe(6_000_000))
    expect(db.profile.monthly_charges_minor).toBe(1_500_500)
  })
})

describe('langue avant la connexion', () => {
  beforeEach(() => {
    db.session = null
  })

  it('follows the browser language when it is offered', async () => {
    browserLanguages(['en-GB', 'en'])
    renderApp('/connexion')
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('en')
  })

  it('follows an Arabic browser, right to left', async () => {
    browserLanguages(['ar-TN', 'fr'])
    renderApp('/connexion')
    expect(await screen.findByRole('heading', { name: ar.auth.login.title })).toBeInTheDocument()
    expect(document.documentElement.dir).toBe('rtl')
  })

  it('falls back to French for other browser languages', async () => {
    browserLanguages(['de-DE'])
    renderApp('/connexion')
    expect(await screen.findByRole('heading', { name: 'Connexion' })).toBeInTheDocument()
  })

  it('lets the visitor pick a language and remembers it', async () => {
    browserLanguages(['de-DE'])
    renderApp('/connexion')
    await screen.findByRole('heading', { name: 'Connexion' })
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Langue' }), 'English')
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en')
    expect(screen.getByRole('link', { name: 'Terms of use' })).toBeInTheDocument()
  })

  it('uses the stored choice before the browser language', async () => {
    browserLanguages(['fr-FR'])
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en')
    renderApp('/connexion')
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('shows the legal pages translated, with the French version as reference', async () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en')
    renderApp('/confidentialite')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Privacy policy' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/Only the French version is legally binding/)).toBeInTheDocument()
  })
})

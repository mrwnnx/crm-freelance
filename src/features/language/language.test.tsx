import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as profile from '@/data/profile'
import { en } from '@/i18n/en'
import { fr } from '@/i18n/fr'
import { db } from '@/test/fakeDb'
import { renderApp } from '@/test/renderApp'
import { TEST_USER_ID } from '@/test/session'

/** Étapes et modèles tels que la base les crée (en français). */
function databaseDefaults() {
  const t = fr.defaults.templates
  db.templates = [
    { key: 'whatsappAfterQuote', channel: 'whatsapp' },
    { key: 'emailAfterQuote', channel: 'email' },
  ].map(({ key, channel }, i) => {
    const tpl = t[key as keyof typeof t]
    return {
      id: `tpl-${i}`,
      user_id: TEST_USER_ID,
      name: tpl.name,
      channel: channel as 'whatsapp' | 'email',
      subject: 'subject' in tpl ? tpl.subject : null,
      body: tpl.body,
      position: i,
      created_at: '',
      updated_at: '',
    }
  })
}

describe('première connexion', () => {
  beforeEach(() => {
    db.profile.language = null
  })

  it('asks for the language once, then opens the app in that language', async () => {
    databaseDefaults()
    // Une étape renommée par l'utilisateur ne doit pas être traduite.
    db.stages[1]!.name = 'Premier appel'
    renderApp('/reglages')

    const group = await screen.findByRole('radiogroup', { name: fr.language.chooseTitle })
    expect(within(group).getByRole('radio', { name: 'Français' })).toBeChecked()
    await userEvent.click(within(group).getByRole('radio', { name: 'English' }))
    // L'écran se montre déjà dans la langue choisie.
    expect(screen.getByRole('heading', { name: en.language.chooseTitle })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: en.language.continue }))

    expect(
      await screen.findByRole('heading', { level: 1, name: en.pages.settings.title }),
    ).toBeInTheDocument()
    expect(profile.updateProfile).toHaveBeenCalledWith(TEST_USER_ID, { language: 'en' })
    expect(document.documentElement.lang).toBe('en')
    expect(localStorage.getItem('crm-language')).toBe('en')

    // Contenu par défaut traduit, contenu modifié gardé.
    expect(db.stages.map((s) => s.name)).toEqual([
      'Prospect',
      'Premier appel',
      en.defaults.stages.quoteSent,
      en.defaults.stages.negotiation,
      en.defaults.stages.won,
      en.defaults.stages.lost,
    ])
    expect(db.templates[1]).toMatchObject({
      name: en.defaults.templates.emailAfterQuote.name,
      subject: en.defaults.templates.emailAfterQuote.subject,
      body: en.defaults.templates.emailAfterQuote.body,
    })
  })

  it('keeps French content when French is chosen', async () => {
    databaseDefaults()
    renderApp('/reglages')
    await userEvent.click(await screen.findByRole('button', { name: fr.language.continue }))
    expect(
      await screen.findByRole('heading', { level: 1, name: fr.pages.settings.title }),
    ).toBeInTheDocument()
    expect(db.profile.language).toBe('fr')
    expect(db.stages[1]?.name).toBe('Premier échange')
    expect(db.templates[0]?.body).toBe(fr.defaults.templates.whatsappAfterQuote.body)
  })
})

describe('langue déjà choisie', () => {
  it('does not ask again and applies the saved language', async () => {
    db.profile.language = 'en'
    renderApp('/reglages')
    expect(
      await screen.findByRole('heading', { level: 1, name: en.pages.settings.title }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: en.language.chooseTitle })).toBeNull()
  })

  it('changes the language from the settings', async () => {
    renderApp('/reglages')
    const group = await screen.findByRole('radiogroup', { name: fr.language.label })
    await userEvent.click(within(group).getByRole('radio', { name: 'English' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: en.pages.settings.title }),
    ).toBeInTheDocument()
    expect(db.profile.language).toBe('en')
    expect(document.documentElement.lang).toBe('en')
    // Les étapes ne sont traduites qu'au premier choix.
    expect(db.stages[1]?.name).toBe('Premier échange')
    // Les dates suivent la langue.
    expect(screen.getAllByRole('radio', { name: 'English' })[0]).toBeChecked()
  })
})

describe('écran de connexion', () => {
  beforeEach(() => {
    db.session = null
  })

  it('switches the language with the small picker', async () => {
    renderApp('/connexion')
    await screen.findByRole('heading', { level: 1, name: fr.auth.login.title })
    const picker = screen.getByRole('navigation', { name: fr.language.label })
    await userEvent.click(within(picker).getByRole('button', { name: 'English' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: en.auth.login.title }),
    ).toBeInTheDocument()
    expect(localStorage.getItem('crm-language')).toBe('en')
  })
})

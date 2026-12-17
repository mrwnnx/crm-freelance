import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { db } from '@/test/fakeDb'
import { renderApp } from '@/test/renderApp'

const section = () => screen.findByRole('region', { name: 'Modèles de messages' })
const names = (channel: 'whatsapp' | 'email') =>
  db.templates
    .filter((t) => t.channel === channel)
    .sort((a, b) => a.position - b.position)
    .map((t) => t.name)

describe('TemplatesSection', () => {
  it('lists the templates by channel', async () => {
    renderApp('/reglages#modeles')
    const region = await section()
    expect(await within(region).findAllByText('Relance après devis')).toHaveLength(2)
    expect(within(region).getByText('Relance après un silence')).toBeInTheDocument()
    expect(
      within(region).getByRole('button', { name: 'Monter Relance après un silence' }),
    ).toBeEnabled()
    expect(
      within(region).getAllByRole('button', { name: 'Monter Relance après devis' })[0],
    ).toBeDisabled()
  })

  it('creates an email template with variables and a live preview', async () => {
    renderApp('/reglages')
    const region = await section()
    await within(region).findByText('Relance après un silence')
    await userEvent.click(within(region).getByRole('button', { name: 'Nouveau modèle' }))
    const dialog = await screen.findByRole('dialog', { name: 'Nouveau modèle' })

    await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))
    expect(within(dialog).getByText('Donne un nom au modèle.')).toBeInTheDocument()
    expect(within(dialog).getByText('Le message est vide.')).toBeInTheDocument()

    await userEvent.type(within(dialog).getByLabelText('Nom du modèle'), 'Après rendez-vous')
    await userEvent.click(within(dialog).getByRole('radio', { name: 'Email' }))
    await userEvent.type(within(dialog).getByLabelText('Objet de l’email'), 'Suite à notre échange')
    await userEvent.type(within(dialog).getByLabelText('Message'), 'Bonjour ')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Prénom' }))
    await userEvent.click(within(dialog).getByRole('button', { name: 'Entreprise' }))
    expect(within(dialog).getByLabelText('Message')).toHaveValue('Bonjour {{prenom}}{{entreprise}}')
    expect(within(dialog).getByTestId('template-preview')).toHaveTextContent(
      'Bonjour SarraAtelier Lina',
    )

    await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(db.templates.find((t) => t.name === 'Après rendez-vous')).toMatchObject({
      channel: 'email',
      subject: 'Suite à notre échange',
      body: 'Bonjour {{prenom}}{{entreprise}}',
      position: 1,
    })
  })

  it('edits, duplicates, reorders and deletes', async () => {
    renderApp('/reglages')
    const region = await section()
    await within(region).findByText('Relance après un silence')

    await userEvent.click(
      within(region).getByRole('button', { name: 'Modifier Relance après un silence' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'Modifier le modèle' })
    const name = within(dialog).getByLabelText('Nom du modèle')
    await userEvent.clear(name)
    await userEvent.type(name, 'Silence')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))
    await within(region).findByText('Silence')

    await userEvent.click(within(region).getByRole('button', { name: 'Monter Silence' }))
    await waitFor(() => expect(names('whatsapp')).toEqual(['Silence', 'Relance après devis']))

    await userEvent.click(within(region).getByRole('button', { name: 'Dupliquer Silence' }))
    await within(region).findByText('Silence (copie)')
    expect(names('whatsapp')).toEqual(['Silence', 'Relance après devis', 'Silence (copie)'])

    await userEvent.click(within(region).getByRole('button', { name: 'Supprimer Silence (copie)' }))
    const confirm = await screen.findByRole('dialog', { name: 'Supprimer « Silence (copie) » ?' })
    await userEvent.click(within(confirm).getByRole('button', { name: 'Supprimer le modèle' }))
    await waitFor(() => expect(names('whatsapp')).toEqual(['Silence', 'Relance après devis']))
  })
})

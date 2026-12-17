import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { db, seedContact, seedOpportunity, stage } from '@/test/fakeDb'
import { renderApp } from '@/test/renderApp'

const order = () => [...db.stages].sort((a, b) => a.position - b.position).map((s) => s.name)

describe('StagesSection', () => {
  it('renames, changes the probability, reorders and adds a stage', async () => {
    renderApp('/reglages')
    const region = await screen.findByRole('region', { name: 'Étapes du pipeline' })
    const name = await within(region).findByLabelText('Nom de l’étape Prospect')
    await userEvent.clear(name)
    await userEvent.type(name, 'Contact{Enter}')
    await waitFor(() => expect(stage('Contact').name).toBe('Contact'))

    const prob = await within(region).findByLabelText('Probabilité de Négociation (%)')
    await userEvent.clear(prob)
    await userEvent.type(prob, '80{Enter}')
    await waitFor(() => expect(stage('Négociation').default_probability).toBe(80))

    await userEvent.click(within(region).getByRole('button', { name: 'Monter Négociation' }))
    await waitFor(() =>
      expect(order()).toEqual([
        'Contact',
        'Premier échange',
        'Négociation',
        'Devis envoyé',
        'Gagné',
        'Perdu',
      ]),
    )
    expect(within(region).getByRole('button', { name: 'Monter Gagné' })).toBeDisabled()

    await userEvent.click(within(region).getByRole('button', { name: 'Ajouter une étape' }))
    await waitFor(() => expect(order()).toContain('Nouvelle étape'))
    expect(order().slice(-3)).toEqual(['Nouvelle étape', 'Gagné', 'Perdu'])
  })

  it('validates the name and refuses to delete a stage with opportunities', async () => {
    const c = seedContact({ name: 'Sarra' })
    seedOpportunity({ title: 'A', contact_id: c.id, stage_id: stage('Prospect').id })
    seedOpportunity({ title: 'B', contact_id: c.id, stage_id: stage('Prospect').id })
    renderApp('/reglages')
    const region = await screen.findByRole('region', { name: 'Étapes du pipeline' })
    const name = await within(region).findByLabelText('Nom de l’étape Premier échange')
    await userEvent.clear(name)
    await userEvent.tab()
    expect(within(region).getByText('Entre 1 et 40 caractères.')).toBeInTheDocument()

    await userEvent.click(within(region).getByRole('button', { name: 'Supprimer Prospect' }))
    expect(
      await screen.findByText('Déplace d’abord ses 2 opportunités vers une autre étape.'),
    ).toBeInTheDocument()

    await userEvent.click(within(region).getByRole('button', { name: 'Supprimer Négociation' }))
    const confirm = await screen.findByRole('dialog', {
      name: 'Supprimer l’étape « Négociation » ?',
    })
    await userEvent.click(within(confirm).getByRole('button', { name: 'Supprimer l’étape' }))
    await waitFor(() => expect(order()).not.toContain('Négociation'))
  })
})

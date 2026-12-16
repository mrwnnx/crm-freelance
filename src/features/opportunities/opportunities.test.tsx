import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { addDays, todayString } from '@/domain/followUp'
import { db, seedContact, seedOpportunity, stage } from '@/test/fakeDb'
import { renderApp } from '@/test/renderApp'

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString()

function seedPipeline() {
  const sarra = seedContact({ name: 'Sarra Ben Ali', company: 'Atelier Lina', phone: '20123456' })
  const nour = seedContact({ name: 'Nour Haddad', email: 'nour@exemple.tn' })
  const refonte = seedOpportunity({
    title: 'Refonte site vitrine',
    contact_id: sarra.id,
    stage_id: stage('Devis envoyé').id,
    amount_minor: 2_400_000,
    probability: 50,
    next_action_date: addDays(todayString(), -3),
    next_action_note: 'Rappeler pour le devis',
  })
  seedOpportunity({
    title: 'Logo pâtisserie',
    contact_id: nour.id,
    amount_minor: 1_200_000,
    next_action_date: todayString(),
  })
  seedOpportunity({
    title: 'Audit UX',
    contact_id: nour.id,
    stage_id: stage('Devis envoyé').id,
    amount_minor: 1_300_000,
  })
  seedOpportunity({
    title: 'Ancien shooting',
    contact_id: nour.id,
    stage_id: stage('Gagné').id,
    amount_minor: 900_000,
    won_at: daysAgo(45),
  })
  return { sarra, nour, refonte }
}

const column = (name: RegExp) => screen.getByRole('region', { name })

describe('PipelinePage', () => {
  it('shows an empty state without opportunities', async () => {
    renderApp('/pipeline')
    expect(await screen.findByText('Ton pipeline est vide')).toBeInTheDocument()
  })

  it('shows columns with counts, totals and follow-up badges', async () => {
    seedPipeline()
    renderApp('/pipeline')
    const devis = await screen.findByRole('region', { name: /^Devis envoyé, 2/ })
    expect(within(devis).getByText('3 700 DT')).toBeInTheDocument()
    expect(within(devis).getByText('En retard · 3 j')).toBeInTheDocument()
    expect(within(devis).getByText('Sarra Ben Ali · Atelier Lina')).toBeInTheDocument()
    expect(within(column(/^Prospect/)).getByText('Aujourd’hui')).toBeInTheDocument()
    expect(screen.getByText('3 opportunités · 4 900 DT en cours')).toBeInTheDocument()
  })

  it('hides old won deals until « Tout afficher » and searches', async () => {
    seedPipeline()
    renderApp('/pipeline')
    const won = await screen.findByRole('region', { name: /^Gagné/ })
    expect(within(won).queryByText('Ancien shooting')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('radio', { name: 'Tout afficher' }))
    expect(within(column(/^Gagné/)).getByText('Ancien shooting')).toBeInTheDocument()

    await userEvent.type(screen.getByRole('searchbox'), 'sarra')
    expect(within(column(/^Devis envoyé/)).getByText('Refonte site vitrine')).toBeInTheDocument()
    expect(screen.queryByText('Audit UX')).not.toBeInTheDocument()
  })

  it('moves a card with the « … » menu', async () => {
    const { refonte } = seedPipeline()
    renderApp('/pipeline')
    await userEvent.click(
      await screen.findByRole('button', { name: 'Actions pour Refonte site vitrine' }),
    )
    await userEvent.click(screen.getByRole('menuitem', { name: 'Changer d’étape' }))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: /Négociation/ }))

    await waitFor(() =>
      expect(within(column(/^Négociation/)).getByText('Refonte site vitrine')).toBeInTheDocument(),
    )
    expect(db.opportunities.find((o) => o.id === refonte.id)?.stage_id).toBe(
      stage('Négociation').id,
    )
    expect(await screen.findByText('Déplacée vers « Négociation ».')).toBeInTheDocument()
  })

  it('rolls back when the move fails', async () => {
    seedPipeline()
    const { fakeOpportunities } = await import('@/test/fakeDb')
    fakeOpportunities.moveOpportunityToStage.mockRejectedValueOnce(new Error('boom'))
    renderApp('/pipeline')
    await userEvent.click(
      await screen.findByRole('button', { name: 'Actions pour Refonte site vitrine' }),
    )
    await userEvent.click(screen.getByRole('menuitem', { name: 'Changer d’étape' }))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: /Négociation/ }))
    expect(await screen.findByText(/Le déplacement n’a pas pu être enregistré/)).toBeInTheDocument()
    expect(within(column(/^Devis envoyé/)).getByText('Refonte site vitrine')).toBeInTheDocument()
  })

  it('asks for confirmation before « Gagné » and the contact becomes a client', async () => {
    const { sarra } = seedPipeline()
    const { router } = renderApp('/pipeline')
    await userEvent.click(
      await screen.findByRole('button', { name: 'Actions pour Refonte site vitrine' }),
    )
    await userEvent.click(screen.getByRole('menuitem', { name: 'Changer d’étape' }))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: /Gagné/ }))
    const dialog = await screen.findByRole('dialog', { name: 'Marquer comme gagnée ?' })
    expect(within(dialog).getByText(/Sarra Ben Ali passera en « Client »/)).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Marquer gagné' }))
    await waitFor(() =>
      expect(within(column(/^Gagné/)).getByText('Refonte site vitrine')).toBeInTheDocument(),
    )

    await router.navigate(`/contacts/${sarra.id}`)
    expect(await screen.findByRole('heading', { name: 'Sarra Ben Ali' })).toBeInTheDocument()
    expect(await screen.findByText('Client')).toBeInTheDocument()
  })

  it('creates an opportunity with a new contact', async () => {
    const { router } = renderApp('/contacts')
    await screen.findByText('Aucun contact pour l’instant')
    await router.navigate('/pipeline')
    await screen.findByText('Ton pipeline est vide')
    await userEvent.click(screen.getAllByRole('button', { name: 'Nouvelle opportunité' })[0]!)
    const dialog = await screen.findByRole('dialog', { name: 'Nouvelle opportunité' })
    await userEvent.type(within(dialog).getByLabelText('Nom du projet *'), 'Site e-commerce')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Créer l’opportunité' }))
    expect(within(dialog).getByText('Choisis ou crée un contact.')).toBeInTheDocument()

    await userEvent.type(within(dialog).getByRole('combobox', { name: 'Contact *' }), 'Nour')
    await userEvent.click(within(dialog).getByRole('option', { name: 'Créer le contact « Nour »' }))
    await userEvent.type(within(dialog).getByLabelText('Montant'), '1 800')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Créer l’opportunité' }))

    await waitFor(() => expect(db.opportunities).toHaveLength(1))
    const [opp] = db.opportunities
    expect(opp).toMatchObject({
      title: 'Site e-commerce',
      amount_minor: 1_800_000,
      probability: 10,
      stage_id: stage('Prospect').id,
      next_action_date: addDays(todayString(), 3),
    })
    expect(db.contacts[0]).toMatchObject({ name: 'Nour', id: opp?.contact_id })
    expect(db.activities[0]).toMatchObject({ type: 'created', note: 'Étape Prospect · 10 %' })
    expect(await screen.findByText('Opportunité créée.')).toBeInTheDocument()
    expect(within(column(/^Prospect/)).getByText('Site e-commerce')).toBeInTheDocument()
  })

  it('picks an existing contact from the search', async () => {
    seedContact({ name: 'Nour Haddad', company: 'Clinique Lumière' })
    renderApp('/pipeline')
    await userEvent.click(await screen.findByRole('button', { name: 'Nouvelle opportunité' }))
    const dialog = await screen.findByRole('dialog')
    await userEvent.type(within(dialog).getByLabelText('Nom du projet *'), 'Audit')
    const combo = within(dialog).getByRole('combobox', { name: 'Contact *' })
    await userEvent.type(combo, 'clinique')
    await userEvent.keyboard('{Enter}')
    expect(within(dialog).getByText('Nour Haddad')).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Créer l’opportunité' }))
    await waitFor(() => expect(db.opportunities).toHaveLength(1))
    expect(db.contacts).toHaveLength(1)
  })
})

describe('OpportunityDetailPage', () => {
  it('shows the follow-up, details and history', async () => {
    const { refonte } = seedPipeline()
    renderApp(`/opportunites/${refonte.id}`)
    expect(await screen.findByRole('heading', { name: 'Refonte site vitrine' })).toBeInTheDocument()
    expect(screen.getByText('Relance en retard · 3 j')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ouvrir la fiche de Sarra Ben Ali' })).toHaveAttribute(
      'href',
      expect.stringContaining('/contacts/'),
    )
    expect(screen.getByText(/en retard de 3 jours/)).toBeInTheDocument()
    expect(screen.getByText('« Rappeler pour le devis »')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /WhatsApp/ })).toHaveAttribute(
      'href',
      'https://wa.me/21620123456',
    )
    expect(screen.getByLabelText('Montant')).toHaveValue('2400')
    expect(screen.getByText('Auto · valeur de l’étape')).toBeInTheDocument()
  })

  it('edits fields in place and resets a manual probability', async () => {
    const { refonte } = seedPipeline()
    renderApp(`/opportunites/${refonte.id}`)
    const amount = await screen.findByLabelText('Montant')
    await userEvent.clear(amount)
    await userEvent.type(amount, '3 000{Enter}')
    await waitFor(() =>
      expect(db.opportunities.find((o) => o.id === refonte.id)?.amount_minor).toBe(3_000_000),
    )

    const probability = screen.getByLabelText('Probabilité')
    await userEvent.clear(probability)
    await userEvent.type(probability, '80{Enter}')
    expect(await screen.findByText(/Modifiée à la main/)).toBeInTheDocument()
    expect(db.opportunities.find((o) => o.id === refonte.id)).toMatchObject({
      probability: 80,
      probability_overridden: true,
    })

    await userEvent.click(screen.getByRole('button', { name: 'Revenir à la valeur de l’étape' }))
    await waitFor(() => expect(screen.getByLabelText('Probabilité')).toHaveValue('50'))
    expect(db.opportunities.find((o) => o.id === refonte.id)?.probability_overridden).toBe(false)
  })

  it('rejects an invalid amount', async () => {
    const { refonte } = seedPipeline()
    renderApp(`/opportunites/${refonte.id}`)
    const amount = await screen.findByLabelText('Montant')
    await userEvent.clear(amount)
    await userEvent.type(amount, 'abc{Enter}')
    expect(await screen.findByText('Entre un montant valide, par ex. 2 400.')).toBeInTheDocument()
  })

  it('marks as won from the header and changes stage with the selector', async () => {
    const { refonte } = seedPipeline()
    renderApp(`/opportunites/${refonte.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Étape : Devis envoyé' }))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: /Négociation/ }))
    expect(await screen.findByRole('button', { name: 'Étape : Négociation' })).toBeInTheDocument()
    expect(await screen.findByText('Devis envoyé → Négociation')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Marquer gagné' }))
    const dialog = await screen.findByRole('dialog', { name: 'Marquer comme gagnée ?' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Marquer gagné' }))
    expect(await screen.findByRole('button', { name: 'Étape : Gagné' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Marquer gagné' })).not.toBeInTheDocument()
    expect(screen.getByText('Opportunité fermée : plus de relance.')).toBeInTheDocument()
  })

  it('deletes the opportunity', async () => {
    const { refonte } = seedPipeline()
    const { router } = renderApp(`/opportunites/${refonte.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Plus d’actions' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Supprimer' }))
    const dialog = await screen.findByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Supprimer l’opportunité' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/pipeline'))
    expect(db.opportunities.find((o) => o.id === refonte.id)).toBeUndefined()
  })

  it('shows a not-found state', async () => {
    renderApp('/opportunites/inconnue')
    expect(
      await screen.findByText('Cette opportunité n’existe pas ou a été supprimée.'),
    ).toBeInTheDocument()
  })
})

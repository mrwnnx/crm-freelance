import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { addDays, todayString } from '@/domain/followUp'
import { db, seedContact, seedOpportunity, stage } from '@/test/fakeDb'
import { renderApp } from '@/test/renderApp'

const day = (n: number) => addDays(todayString(), n)

function seed() {
  const sarra = seedContact({ name: 'Sarra Ben Ali', phone: '20123456', email: 'sarra@exemple.tn' })
  const youssef = seedContact({ name: 'Youssef Trabelsi' })
  const nour = seedContact({ name: 'Nour Haddad' })
  const refonte = seedOpportunity({
    title: 'Refonte site vitrine',
    contact_id: sarra.id,
    stage_id: stage('Devis envoyé').id,
    amount_minor: 2_400_000,
    probability: 50,
    next_action_date: day(-3),
    next_action_note: 'Rappeler pour le devis',
  })
  seedOpportunity({
    title: 'Identité Dar El Jeld',
    contact_id: youssef.id,
    stage_id: stage('Devis envoyé').id,
    amount_minor: 3_200_000,
    probability: 50,
    next_action_date: day(-1),
  })
  seedOpportunity({
    title: 'Site clinique',
    contact_id: nour.id,
    amount_minor: 1_800_000,
    probability: 10,
    next_action_date: todayString(),
  })
  seedOpportunity({ title: 'Landing', contact_id: nour.id, next_action_date: day(2) })
  seedOpportunity({ title: 'Plus tard', contact_id: nour.id, next_action_date: day(20) })
  seedOpportunity({
    title: 'Gagné ancien',
    contact_id: nour.id,
    stage_id: stage('Gagné').id,
    next_action_date: day(-10),
  })
  return { sarra, refonte }
}

const section = (name: string) => screen.getByRole('region', { name: new RegExp(`^${name}`) })

describe('TodayPage', () => {
  it('greets the user and shows the empty state', async () => {
    renderApp('/')
    expect(await screen.findByRole('heading', { name: 'Bonjour Sarra' })).toBeInTheDocument()
    expect(await screen.findByText('Rien à relancer aujourd’hui')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Voir le pipeline' })).toHaveAttribute(
      'href',
      '/pipeline',
    )
  })

  it('groups follow-ups and shows the overdue badge in the navigation', async () => {
    seed()
    renderApp('/')
    const overdue = await screen.findByRole('region', { name: /^En retard/ })
    const rows = within(overdue).getAllByRole('listitem')
    expect(rows.map((r) => within(r).getAllByRole('link')[0]?.textContent)).toEqual([
      'Sarra Ben Ali',
      'Youssef Trabelsi',
    ])
    expect(within(overdue).getByText('En retard de 3 jours')).toBeInTheDocument()
    expect(
      within(overdue).getByText('Refonte site vitrine · Rappeler pour le devis'),
    ).toBeInTheDocument()
    expect(within(section('Aujourd’hui')).getByText('Site clinique')).toBeInTheDocument()
    expect(within(section('Cette semaine')).getByText('Landing')).toBeInTheDocument()
    expect(screen.queryByText('Plus tard')).not.toBeInTheDocument()
    expect(screen.queryByText('Gagné ancien')).not.toBeInTheDocument()
    expect(screen.getAllByText('2 relances en retard').length).toBeGreaterThan(0)
    expect(screen.getByText(/2 relances en retard, 1 pour aujourd’hui/)).toBeInTheDocument()
    expect(within(overdue).getByRole('button', { name: 'WhatsApp à Sarra Ben Ali' })).toBeEnabled()
    expect(within(overdue).getByRole('button', { name: 'Email à Sarra Ben Ali' })).toBeEnabled()
    expect(
      within(overdue).getByRole('button', { name: 'WhatsApp à Youssef Trabelsi' }),
    ).toBeDisabled()
  })

  it('shows the pipeline summary with the weighted total', async () => {
    seed()
    renderApp('/')
    const summary = await screen.findByRole('complementary', { name: 'Pipeline en cours' })
    // Pondéré : 2 400 × 50 % + 3 200 × 50 % + 1 800 × 10 % = 2 980 DT
    expect(within(summary).getByText('5 600 DT')).toBeInTheDocument()
    expect(within(summary).getByText('2 980 DT')).toBeInTheDocument()
  })

  it('records a follow-up with the next date and a stage change in one save', async () => {
    const { refonte } = seed()
    renderApp('/')
    const overdue = await screen.findByRole('region', { name: /^En retard/ })
    await userEvent.click(
      within(overdue).getByRole('button', { name: 'Fait: Refonte site vitrine' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'Relance faite' })
    expect(within(dialog).getByText('Sarra Ben Ali · Refonte site vitrine')).toBeInTheDocument()
    expect(within(dialog).getByRole('radio', { name: 'Dans 3 jours' })).toBeChecked()

    await userEvent.click(within(dialog).getByRole('radio', { name: 'WhatsApp' }))
    await userEvent.click(within(dialog).getByRole('radio', { name: 'Pas de réponse' }))
    await userEvent.type(within(dialog).getByLabelText('Note (facultatif)'), 'Vu, pas de réponse')
    await userEvent.click(within(dialog).getByRole('radio', { name: 'Dans 1 semaine' }))
    await userEvent.type(within(dialog).getByLabelText('Note', { exact: true }), 'Relancer encore')
    await userEvent.selectOptions(
      within(dialog).getByLabelText('Changer l’étape (facultatif)'),
      'Négociation · 75 %',
    )
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))

    await waitFor(() =>
      expect(db.opportunities.find((o) => o.id === refonte.id)?.stage_id).toBe(
        stage('Négociation').id,
      ),
    )
    expect(db.opportunities.find((o) => o.id === refonte.id)).toMatchObject({
      next_action_date: day(7),
      next_action_note: 'Relancer encore',
      probability: 75,
    })
    expect(db.activities.find((a) => a.type === 'whatsapp')).toMatchObject({
      outcome: 'no_answer',
      note: 'Vu, pas de réponse',
      opportunity_id: refonte.id,
    })
    expect(await screen.findByText('Échange enregistré.')).toBeInTheDocument()
    await waitFor(() =>
      expect(
        within(section('Cette semaine')).getByText('Refonte site vitrine · Relancer encore'),
      ).toBeInTheDocument(),
    )
  })

  it('can clear the next follow-up', async () => {
    const { refonte } = seed()
    renderApp('/')
    const overdue = await screen.findByRole('region', { name: /^En retard/ })
    await userEvent.click(
      within(overdue).getByRole('button', { name: 'Fait: Refonte site vitrine' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'Relance faite' })
    await userEvent.click(within(dialog).getByRole('radio', { name: 'Pas de relance' }))
    expect(within(dialog).queryByLabelText('Date')).not.toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))
    await waitFor(() =>
      expect(db.opportunities.find((o) => o.id === refonte.id)?.next_action_date).toBeNull(),
    )
    expect(db.activities.find((a) => a.type === 'call')).toBeTruthy()
  })

  it('postpones without creating an activity', async () => {
    const { refonte } = seed()
    renderApp('/')
    const overdue = await screen.findByRole('region', { name: /^En retard/ })
    await userEvent.click(
      within(overdue).getByRole('button', { name: 'Reporter: Refonte site vitrine' }),
    )
    await userEvent.click(await screen.findByRole('menuitem', { name: /^Demain/ }))
    await waitFor(() =>
      expect(db.opportunities.find((o) => o.id === refonte.id)?.next_action_date).toBe(day(1)),
    )
    expect(db.activities).toHaveLength(0)
    expect(await screen.findByText(/Relance reportée au/)).toBeInTheDocument()
  })

  it('postpones to a chosen date', async () => {
    const { refonte } = seed()
    renderApp('/')
    const overdue = await screen.findByRole('region', { name: /^En retard/ })
    await userEvent.click(
      within(overdue).getByRole('button', { name: 'Reporter: Refonte site vitrine' }),
    )
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Choisir une date…' }))
    const dialog = await screen.findByRole('dialog', { name: 'Reporter la relance' })
    const input = within(dialog).getByLabelText('Nouvelle date')
    await userEvent.clear(input)
    await userEvent.type(input, day(10))
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))
    await waitFor(() =>
      expect(db.opportunities.find((o) => o.id === refonte.id)?.next_action_date).toBe(day(10)),
    )
  })
})

describe('History', () => {
  it('adds an activity from the contact page', async () => {
    const { sarra } = seed()
    renderApp(`/contacts/${sarra.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Ajouter un échange' }))
    const dialog = await screen.findByRole('dialog', { name: 'Ajouter un échange' })
    await userEvent.click(within(dialog).getByRole('radio', { name: 'Rendez-vous' }))
    await userEvent.click(within(dialog).getByRole('radio', { name: 'Intéressé' }))
    await userEvent.type(within(dialog).getByLabelText('Note (facultatif)'), 'Café au Lac')
    await userEvent.selectOptions(
      within(dialog).getByLabelText('Opportunité'),
      'Refonte site vitrine',
    )
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))

    expect(await screen.findByText('Café au Lac')).toBeInTheDocument()
    expect(db.activities[0]).toMatchObject({
      type: 'meeting',
      outcome: 'interested',
      contact_id: sarra.id,
    })
  })

  it('opens « Relance faite » from the opportunity page', async () => {
    const { refonte } = seed()
    renderApp(`/opportunites/${refonte.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Fait' }))
    expect(await screen.findByRole('dialog', { name: 'Relance faite' })).toBeInTheDocument()
  })
})

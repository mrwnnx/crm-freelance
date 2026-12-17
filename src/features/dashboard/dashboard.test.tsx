import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { addDays, todayString } from '@/domain/followUp'
import { db, seedContact, seedOpportunity, stage } from '@/test/fakeDb'
import { renderApp } from '@/test/renderApp'

const now = new Date().toISOString()

function seed() {
  const sarra = seedContact({ name: 'Sarra Ben Ali', source: 'instagram', created_at: now })
  const nour = seedContact({ name: 'Nour Haddad', source: 'linkedin', created_at: now })
  seedOpportunity({
    title: 'Refonte',
    contact_id: sarra.id,
    stage_id: stage('Gagné').id,
    amount_minor: 2_400_000,
    won_at: now,
  })
  seedOpportunity({
    title: 'Landing',
    contact_id: nour.id,
    stage_id: stage('Perdu').id,
    lost_at: now,
  })
  seedOpportunity({
    title: 'Site',
    contact_id: nour.id,
    stage_id: stage('Devis envoyé').id,
    amount_minor: 3_000_000,
    probability: 50,
    next_action_date: addDays(todayString(), -1),
  })
  seedOpportunity({ title: 'Logo', contact_id: nour.id, currency: 'EUR', amount_minor: 50_000 })
}

describe('DashboardPage', () => {
  it('shows the KPIs, sources and the goal invitation', async () => {
    seed()
    renderApp('/tableau-de-bord')
    expect(await screen.findByRole('heading', { name: 'Tableau de bord' })).toBeInTheDocument()
    expect(await screen.findByText('CA signé')).toBeInTheDocument()
    expect(screen.getAllByText(/^2\s400\sDT$/)).toHaveLength(2)
    expect(screen.getByText('1 affaire gagnée')).toBeInTheDocument()
    expect(screen.getByText(/^1\s500\sDT$/)).toBeInTheDocument()
    expect(screen.getByText('50 %')).toBeInTheDocument()
    expect(screen.getByText('1 gagnée · 1 perdue')).toBeInTheDocument()
    expect(screen.getByText('1 opportunité en EUR non comptée.')).toBeInTheDocument()
    const sources = screen.getByRole('region', { name: 'Sources' })
    expect(within(sources).getByText('Instagram')).toBeInTheDocument()
    expect(within(sources).getByText('LinkedIn')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Fixer mon objectif' })).toHaveAttribute(
      'href',
      '/reglages#objectif',
    )
    expect(screen.getAllByRole('link', { name: /Tableau de bord/ })[0]).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('changes the period', async () => {
    seed()
    renderApp('/tableau-de-bord')
    await userEvent.click(await screen.findByRole('radio', { name: 'Mois précédent' }))
    expect(screen.getByText('Aucune affaire clôturée')).toBeInTheDocument()
    expect(screen.getByText('Aucun nouveau contact sur cette période.')).toBeInTheDocument()
  })

  it('shows the goal bar and the TJM once a goal is set', async () => {
    seed()
    Object.assign(db.profile, {
      monthly_goal_minor: 6_000_000,
      monthly_charges_minor: 2_000_000,
      working_days_per_month: 20,
    })
    renderApp('/tableau-de-bord')
    const card = await screen.findByRole('region', { name: 'Objectif du mois' })
    expect(within(card).getByText('40 %')).toBeInTheDocument()
    expect(within(card).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '40')
    expect(within(card).getByText(/Encore 3\s600\sDT à signer/)).toBeInTheDocument()
    expect(within(card).getByText(/^100\sDT \/ jour$/)).toBeInTheDocument()
    expect(within(card).getByText(/^300\sDT \/ jour$/)).toBeInTheDocument()
  })

  it('shows the compact goal card on Today', async () => {
    Object.assign(db.profile, { monthly_goal_minor: 6_000_000 })
    renderApp('/')
    const card = await screen.findByRole('region', { name: 'Objectif du mois' })
    expect(within(card).getByRole('link', { name: 'Voir le tableau de bord' })).toHaveAttribute(
      'href',
      '/tableau-de-bord',
    )
  })
})

describe('GoalSettingsSection', () => {
  it('saves the goal, charges and working days', async () => {
    renderApp('/reglages#objectif')
    const region = await screen.findByRole('region', { name: 'Objectif et charges' })
    const goal = await within(region).findByLabelText('Objectif mensuel (DT)')
    await userEvent.type(goal, 'abc')
    await userEvent.click(within(region).getByRole('button', { name: 'Enregistrer' }))
    expect(within(region).getByText('Entre un montant valide, par ex. 6 000.')).toBeInTheDocument()

    await userEvent.clear(goal)
    await userEvent.type(goal, '6 000')
    await userEvent.type(within(region).getByLabelText('Charges mensuelles (DT)'), '2000,5')
    const days = within(region).getByLabelText('Jours travaillés par mois')
    await userEvent.clear(days)
    await userEvent.type(days, '40')
    await userEvent.click(within(region).getByRole('button', { name: 'Enregistrer' }))
    expect(within(region).getByText('Entre 1 et 31 jours.')).toBeInTheDocument()

    await userEvent.clear(days)
    await userEvent.type(days, '18')
    await userEvent.click(within(region).getByRole('button', { name: 'Enregistrer' }))
    await waitFor(() =>
      expect(db.profile).toMatchObject({
        monthly_goal_minor: 6_000_000,
        monthly_charges_minor: 2_000_500,
        working_days_per_month: 18,
      }),
    )
  })
})

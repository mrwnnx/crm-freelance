import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { addDays, addMonths, todayString } from '@/domain/followUp'
import { db, seedContact, seedOpportunity, stage } from '@/test/fakeDb'
import { renderApp } from '@/test/renderApp'

describe('Lost reason', () => {
  it('asks for a reason and plans a follow-up in 6 months', async () => {
    const c = seedContact({ name: 'Sarra Ben Ali' })
    const opp = seedOpportunity({
      title: 'Refonte',
      contact_id: c.id,
      stage_id: stage('Devis envoyé').id,
    })
    renderApp(`/opportunites/${opp.id}`)
    await userEvent.click(await screen.findByRole('button', { name: /^Étape : / }))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: /Perdu/ }))
    const dialog = await screen.findByRole('dialog', { name: 'Marquer comme perdue ?' })
    await userEvent.click(within(dialog).getByRole('radio', { name: 'Trop cher' }))
    expect(within(dialog).getByRole('checkbox', { name: /Me rappeler dans 6 mois/ })).toBeChecked()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Marquer perdu' }))

    await waitFor(() =>
      expect(db.opportunities[0]).toMatchObject({
        stage_id: stage('Perdu').id,
        lost_reason: 'price',
        next_action_date: addMonths(todayString(), 6),
        next_action_note: 'Reprendre contact',
      }),
    )
    expect(await screen.findByText('Perdue · Trop cher')).toBeInTheDocument()
  })

  it('can skip the reminder', async () => {
    const c = seedContact({ name: 'Nour' })
    const opp = seedOpportunity({ title: 'Site', contact_id: c.id })
    renderApp(`/opportunites/${opp.id}`)
    await userEvent.click(await screen.findByRole('button', { name: /^Étape : / }))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: /Perdu/ }))
    const dialog = await screen.findByRole('dialog', { name: 'Marquer comme perdue ?' })
    await userEvent.click(within(dialog).getByRole('checkbox', { name: /Me rappeler/ }))
    await userEvent.click(within(dialog).getByRole('button', { name: 'Marquer perdu' }))
    await waitFor(() =>
      expect(db.opportunities[0]).toMatchObject({ lost_reason: null, next_action_date: null }),
    )
  })

  it('shows lost deals to recontact on Today and reopens them', async () => {
    const c = seedContact({ name: 'Youssef Trabelsi' })
    seedOpportunity({
      title: 'Identité',
      contact_id: c.id,
      stage_id: stage('Perdu').id,
      lost_reason: 'timing',
      next_action_date: addDays(todayString(), -1),
      next_action_note: 'Reprendre contact',
    })
    renderApp('/')
    const overdue = await screen.findByRole('region', { name: /^En retard/ })
    expect(
      within(overdue).getByText('Perdue · à recontacter · Identité · Reprendre contact'),
    ).toBeInTheDocument()
    await userEvent.click(within(overdue).getByRole('button', { name: /Fait/ }))
    const dialog = await screen.findByRole('dialog', { name: /Relance faite/ })
    await userEvent.selectOptions(
      within(dialog).getByLabelText('Remettre dans le pipeline'),
      stage('Premier échange').id,
    )
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))
    await waitFor(() =>
      expect(db.opportunities[0]).toMatchObject({
        stage_id: stage('Premier échange').id,
        lost_reason: null,
      }),
    )
  })
})

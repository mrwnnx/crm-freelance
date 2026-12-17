import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { addDays, todayString } from '@/domain/followUp'
import { db, seedContact, seedOpportunity, stage } from '@/test/fakeDb'
import { renderApp } from '@/test/renderApp'

const openExternal = vi.hoisted(() => vi.fn())
vi.mock('@/lib/external', () => ({ openExternal }))

beforeEach(() => openExternal.mockClear())

function seed() {
  const sarra = seedContact({
    name: 'Sarra Ben Ali',
    company: 'Atelier Lina',
    phone: '20123456',
    email: 'sarra@exemple.tn',
  })
  const refonte = seedOpportunity({
    title: 'Refonte site vitrine',
    contact_id: sarra.id,
    stage_id: stage('Devis envoyé').id,
    amount_minor: 2_400_000,
    next_action_date: addDays(todayString(), -2),
  })
  return { sarra, refonte }
}

describe('SendMessageDialog', () => {
  it('sends a WhatsApp from Today, logs it and plans the next follow-up', async () => {
    const { refonte } = seed()
    renderApp('/')
    await userEvent.click(await screen.findByRole('button', { name: 'WhatsApp à Sarra Ben Ali' }))

    const dialog = await screen.findByRole('dialog', { name: 'Envoyer un WhatsApp' })
    const message = within(dialog).getByLabelText('Message')
    await waitFor(() =>
      expect((message as HTMLTextAreaElement).value).toMatch(
        /^Bonjour Sarra, je reviens vers vous au sujet du devis pour Refonte site vitrine \(2\s400\sDT\)\. Sarra$/,
      ),
    )
    // Un autre modèle remplace le texte.
    await userEvent.click(within(dialog).getByRole('radio', { name: 'Relance après un silence' }))
    expect((message as HTMLTextAreaElement).value).toMatch(/^Bonjour Sarra, est-ce que/)

    await userEvent.click(within(dialog).getByRole('button', { name: 'Ouvrir WhatsApp' }))
    expect(openExternal).toHaveBeenCalledWith(
      expect.stringMatching(/^https:\/\/wa\.me\/21620123456\?text=Bonjour%20Sarra/),
    )
    const next = await screen.findByRole('dialog', { name: 'Prochaine relance' })
    expect(db.activities).toHaveLength(1)
    expect(db.activities[0]).toMatchObject({ type: 'whatsapp', opportunity_id: refonte.id })
    expect(db.activities[0]?.note).toMatch(/^Bonjour Sarra, est-ce que/)

    await userEvent.click(within(next).getByRole('button', { name: 'Enregistrer' }))
    await waitFor(() =>
      expect(db.opportunities.find((o) => o.id === refonte.id)?.next_action_date).toBe(
        addDays(todayString(), 3),
      ),
    )
  })

  it('opens an email with the subject and lets "Plus tard" keep the date', async () => {
    const { refonte } = seed()
    renderApp(`/opportunites/${refonte.id}`)
    await userEvent.click(await screen.findByRole('button', { name: /Email/ }))
    const dialog = await screen.findByRole('dialog', { name: 'Envoyer un email' })
    await waitFor(() =>
      expect(within(dialog).getByLabelText('Objet')).toHaveValue(
        'Votre devis pour Refonte site vitrine',
      ),
    )
    await userEvent.click(within(dialog).getByRole('button', { name: 'Ouvrir l’email' }))
    expect(openExternal).toHaveBeenCalledWith(
      expect.stringMatching(/^mailto:sarra@exemple\.tn\?subject=Votre%20devis/),
    )

    const next = await screen.findByRole('dialog', { name: 'Prochaine relance' })
    expect(db.activities[0]).toMatchObject({ type: 'email' })
    await userEvent.click(within(next).getByRole('button', { name: 'Plus tard' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(db.opportunities.find((o) => o.id === refonte.id)?.next_action_date).toBe(
      addDays(todayString(), -2),
    )
  })

  it('requires a message and only logs the exchange from the contact page', async () => {
    const { sarra } = seed()
    renderApp(`/contacts/${sarra.id}`)
    await userEvent.click((await screen.findAllByRole('button', { name: /WhatsApp/ }))[0]!)
    const dialog = await screen.findByRole('dialog', { name: 'Envoyer un WhatsApp' })
    const message = within(dialog).getByLabelText('Message')
    await waitFor(() => expect(message).not.toHaveValue(''))
    await userEvent.clear(message)
    await userEvent.click(within(dialog).getByRole('button', { name: 'Ouvrir WhatsApp' }))
    expect(within(dialog).getByText('Écris un message.')).toBeInTheDocument()
    expect(openExternal).not.toHaveBeenCalled()

    await userEvent.type(message, 'Salut !')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Ouvrir WhatsApp' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(db.activities[0]).toMatchObject({
      type: 'whatsapp',
      note: 'Salut !',
      opportunity_id: null,
    })
  })
})

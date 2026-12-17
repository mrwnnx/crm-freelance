import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { db, seedActivity, seedContact, seedOpportunity, stage } from '@/test/fakeDb'
import { renderApp } from '@/test/renderApp'

describe('ContactsPage', () => {
  it('shows an empty state', async () => {
    renderApp('/contacts')
    expect(await screen.findByText('Aucun contact pour l’instant')).toBeInTheDocument()
  })

  it('lists contacts with derived status, open deals and last activity', async () => {
    const sarra = seedContact({
      name: 'Sarra Ben Ali',
      company: 'Atelier Lina',
      source: 'instagram',
    })
    seedOpportunity({ title: 'Shooting', contact_id: sarra.id, stage_id: stage('Gagné').id })
    seedOpportunity({ title: 'Refonte', contact_id: sarra.id })
    seedContact({ name: 'Nour Haddad' })
    renderApp('/contacts')

    const table = await screen.findByRole('table')
    const sarraRow = within(table).getByRole('link', { name: 'Sarra Ben Ali' }).closest('tr')!
    expect(within(sarraRow).getByText('Client')).toBeInTheDocument()
    expect(within(sarraRow).getByText('1 en cours')).toBeInTheDocument()
    expect(within(sarraRow).getByText('Instagram')).toBeInTheDocument()
    const nourRow = within(table).getByRole('link', { name: 'Nour Haddad' }).closest('tr')!
    expect(within(nourRow).getByText('Prospect')).toBeInTheDocument()
    expect(within(nourRow).getByText('Jamais contacté')).toBeInTheDocument()
    expect(screen.getByText('2 contacts')).toBeInTheDocument()
  })

  it('filters by status and searches', async () => {
    const sarra = seedContact({ name: 'Sarra Ben Ali', phone: '+216 20 123 456' })
    seedOpportunity({ title: 'Shooting', contact_id: sarra.id, stage_id: stage('Gagné').id })
    seedContact({ name: 'Nour Haddad', company: 'Clinique Lumière' })
    renderApp('/contacts')
    const table = await screen.findByRole('table')

    await userEvent.click(screen.getByRole('radio', { name: /Clients/ }))
    expect(within(table).queryByText('Nour Haddad')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('radio', { name: /Prospects/ }))
    expect(within(table).queryByText('Sarra Ben Ali')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('radio', { name: /Tous/ }))

    await userEvent.type(screen.getByRole('searchbox'), 'lumiere')
    expect(within(table).getByText('Nour Haddad')).toBeInTheDocument()
    expect(within(table).queryByText('Sarra Ben Ali')).not.toBeInTheDocument()

    await userEvent.clear(screen.getByRole('searchbox'))
    await userEvent.type(screen.getByRole('searchbox'), '20 123')
    const results = screen.getByRole('table')
    expect(within(results).getByText('Sarra Ben Ali')).toBeInTheDocument()
    expect(within(results).queryByText('Nour Haddad')).not.toBeInTheDocument()
  })

  it('creates a contact with +216 and opens its page', async () => {
    const { router } = renderApp('/contacts')
    await userEvent.click(await screen.findByRole('button', { name: 'Ajouter un contact' }))
    const dialog = await screen.findByRole('dialog', { name: 'Nouveau contact' })

    await userEvent.click(within(dialog).getByRole('button', { name: 'Créer le contact' }))
    expect(await within(dialog).findByText('Le nom est obligatoire.')).toBeInTheDocument()

    await userEvent.type(within(dialog).getByLabelText('Nom *'), 'Hatem Kallel')
    await userEvent.type(within(dialog).getByLabelText('Téléphone'), '20 445 118')
    expect(within(dialog).getByText('+216 ajouté automatiquement')).toBeInTheDocument()
    await userEvent.selectOptions(within(dialog).getByLabelText('Source'), 'Instagram')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Créer le contact' }))

    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/contacts\/.+/))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Hatem Kallel' }),
    ).toBeInTheDocument()
    expect(db.contacts[0]).toMatchObject({
      name: 'Hatem Kallel',
      phone: '+216 20 445 118',
      source: 'instagram',
    })
  })

  it('warns about duplicates without blocking', async () => {
    seedContact({ name: 'Hatem Kallel', email: 'hatem@kallelshop.tn', phone: '+216 20 445 118' })
    renderApp('/contacts')
    await userEvent.click((await screen.findAllByRole('button', { name: 'Nouveau contact' }))[0]!)
    const dialog = await screen.findByRole('dialog', { name: 'Nouveau contact' })
    await userEvent.type(within(dialog).getByLabelText('Email'), 'Hatem@KallelShop.tn')
    expect(
      within(dialog).getByText('Un contact avec cet email existe déjà : Hatem Kallel.'),
    ).toBeInTheDocument()
    expect(within(dialog).getByRole('link', { name: 'Voir la fiche' })).toBeInTheDocument()

    await userEvent.clear(within(dialog).getByLabelText('Email'))
    await userEvent.type(within(dialog).getByLabelText('Téléphone'), '20445118')
    expect(
      within(dialog).getByText('Un contact avec ce numéro existe déjà : Hatem Kallel.'),
    ).toBeInTheDocument()
  })
})

describe('Export CSV', () => {
  it('downloads the contacts shown, with French labels', async () => {
    const sarra = seedContact({ name: 'Sarra Ben Ali', source: 'instagram' })
    seedOpportunity({ title: 'Shooting', contact_id: sarra.id, stage_id: stage('Gagné').id })
    seedContact({ name: 'Nour Haddad' })
    let exported: Blob | undefined
    URL.createObjectURL = vi.fn((blob: Blob) => {
      exported = blob
      return 'blob:contacts'
    })
    URL.revokeObjectURL = vi.fn()
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    renderApp('/contacts?statut=client')
    await userEvent.click(await screen.findByRole('button', { name: 'Exporter' }))

    expect(click).toHaveBeenCalled()
    const text = await exported!.text()
    expect(text).toContain('Nom;Entreprise;Téléphone;Email;Source;Statut;Notes')
    expect(text).toContain('Sarra Ben Ali;;;;Instagram;Client;')
    expect(text).not.toContain('Nour Haddad')
    expect(await screen.findByText('1 contact exporté.')).toBeInTheDocument()
    click.mockRestore()
  })
})

describe('ContactDetailPage', () => {
  it('shows the details, opportunities and history', async () => {
    const sarra = seedContact({
      name: 'Sarra Ben Ali',
      company: 'Atelier Lina',
      phone: '+216 20 123 456',
      email: 'sarra@atelierlina.tn',
      notes: 'Préfère WhatsApp le soir.',
      source: 'instagram',
    })
    seedOpportunity({
      title: 'Refonte site vitrine',
      contact_id: sarra.id,
      stage_id: stage('Devis envoyé').id,
      amount_minor: 2_400_000,
    })
    seedActivity({ contact_id: sarra.id, type: 'call', outcome: 'interested', note: 'Découverte' })
    renderApp(`/contacts/${sarra.id}`)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Sarra Ben Ali' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Prospect')).toBeInTheDocument()
    expect(screen.getByText('Préfère WhatsApp le soir.')).toBeInTheDocument()
    expect(await screen.findByText('Refonte site vitrine')).toBeInTheDocument()
    expect(screen.getByText('Devis envoyé')).toBeInTheDocument()
    expect(screen.getByText(/2\s400\sDT/)).toBeInTheDocument()
    expect(await screen.findByText('Découverte')).toBeInTheDocument()
    expect(screen.getByText('Intéressé')).toBeInTheDocument()

    expect(screen.getAllByRole('button', { name: /WhatsApp/ })[0]).toBeEnabled()
    expect(screen.getAllByRole('link', { name: /Appeler/ })[0]).toHaveAttribute(
      'href',
      'tel:+21620123456',
    )
    expect(screen.getAllByRole('button', { name: /Email/ })[0]).toBeEnabled()
  })

  it('edits the contact', async () => {
    const c = seedContact({ name: 'Nour Haddad' })
    renderApp(`/contacts/${c.id}`)
    await userEvent.click(
      (await screen.findAllByRole('button', { name: 'Modifier le contact' }))[0]!,
    )
    const dialog = await screen.findByRole('dialog', { name: 'Modifier le contact' })
    await userEvent.type(within(dialog).getByLabelText('Entreprise'), 'Clinique Lumière')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))
    expect(await screen.findByText(/Clinique Lumière · Source/)).toBeInTheDocument()
  })

  it('deletes the contact with its opportunities and activities', async () => {
    const c = seedContact({ name: 'Amine Gharbi' })
    seedOpportunity({ title: 'App', contact_id: c.id })
    seedOpportunity({ title: 'Site', contact_id: c.id })
    seedActivity({ contact_id: c.id })
    const { router } = renderApp(`/contacts/${c.id}`)

    await userEvent.click((await screen.findAllByRole('button', { name: 'Plus d’actions' }))[0]!)
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Supprimer' }))
    const dialog = await screen.findByRole('dialog', { name: 'Supprimer Amine Gharbi ?' })
    expect(
      await within(dialog).findByText(
        'Cette action est définitive. 2 opportunités et 1 échange seront aussi supprimés.',
      ),
    ).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Supprimer le contact' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/contacts'))
    expect(db.contacts).toHaveLength(0)
    expect(db.opportunities).toHaveLength(0)
  })

  it('says when the contact does not exist', async () => {
    renderApp('/contacts/inconnu')
    expect(
      await screen.findByText('Ce contact n’existe pas ou a été supprimé.'),
    ).toBeInTheDocument()
  })
})

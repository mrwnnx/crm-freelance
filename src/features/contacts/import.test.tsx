import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { db, seedContact } from '@/test/fakeDb'
import { renderApp } from '@/test/renderApp'

const csv = (text: string, name = 'clients.csv') => new File([text], name, { type: 'text/csv' })

describe('ImportContactsDialog', () => {
  it('maps columns, previews, skips duplicates and imports', async () => {
    seedContact({ name: 'Déjà là', email: 'sarra@ex.tn' })
    renderApp('/contacts')
    await userEvent.click(await screen.findByRole('button', { name: 'Importer' }))
    const dialog = await screen.findByRole('dialog', { name: 'Importer des contacts' })
    expect(
      within(dialog).getByRole('button', { name: 'Télécharger le modèle' }),
    ).toBeInTheDocument()

    await userEvent.upload(
      within(dialog).getByLabelText('Fichier CSV'),
      csv(
        'Nom;Société;Tél;E-mail;Origine\n' +
          'Sarra Ben Ali;Atelier;20123456;SARRA@ex.tn;Instagram\n' +
          'Nour Haddad;;22 333 444;;LinkedIn\n' +
          ';;;;\n' +
          'Amine;Kounouz;;amine@ex.tn;Salon\n',
      ),
    )
    expect(await within(dialog).findByText('clients.csv')).toBeInTheDocument()
    expect(within(dialog).getByLabelText('Nom *')).toHaveValue('0')
    expect(within(dialog).getByLabelText('Email')).toHaveValue('3')
    expect(within(dialog).getByLabelText('Notes')).toHaveValue('')
    expect(within(dialog).getByRole('cell', { name: 'Nour Haddad' })).toBeInTheDocument()
    expect(within(dialog).getByText('2 contacts à importer')).toBeInTheDocument()
    expect(within(dialog).getByText('1 doublon ignoré')).toBeInTheDocument()

    await userEvent.click(within(dialog).getByRole('button', { name: 'Importer 2 contacts' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await screen.findByText('2 contacts importés.')).toBeInTheDocument()
    expect(db.contacts.find((c) => c.name === 'Amine')).toMatchObject({
      company: 'Kounouz',
      source: 'evenement',
    })
    expect(db.contacts.find((c) => c.name === 'Nour Haddad')?.source).toBe('linkedin')
  })

  it('requires the name column and refuses an empty file', async () => {
    renderApp('/contacts')
    await userEvent.click(await screen.findByRole('button', { name: 'Importer' }))
    const dialog = await screen.findByRole('dialog', { name: 'Importer des contacts' })
    await userEvent.upload(within(dialog).getByLabelText('Fichier CSV'), csv('Nom\n'))
    expect(await within(dialog).findByText('Ce fichier est vide.')).toBeInTheDocument()

    await userEvent.upload(within(dialog).getByLabelText('Fichier CSV'), csv('Qui,Quoi\nA,B\n'))
    const submit = await within(dialog).findByRole('button', { name: 'Importer 0 contacts' })
    await userEvent.click(submit)
    expect(within(dialog).getByText('Choisis la colonne du nom.')).toBeInTheDocument()
    await userEvent.selectOptions(within(dialog).getByLabelText('Nom *'), '0')
    expect(within(dialog).getByText('1 contact à importer')).toBeInTheDocument()

    await userEvent.click(within(dialog).getByRole('button', { name: 'Changer de fichier' }))
    expect(within(dialog).getByLabelText('Fichier CSV')).toBeInTheDocument()
  })
})

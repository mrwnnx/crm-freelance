import { expect, test, type Page } from '@playwright/test'

/** Parcours V2 (docs/SPEC_V2.md §4), contre une base Supabase de test avec 0002 appliquée. */
test.skip(
  !process.env.E2E_SUPABASE_URL || !process.env.E2E_SUPABASE_ANON_KEY,
  'Base de test absente : définis E2E_SUPABASE_URL et E2E_SUPABASE_ANON_KEY.',
)

async function signUp(page: Page) {
  const id = `${Date.now()}${Math.floor(Math.random() * 1000)}`
  const domain = process.env.E2E_EMAIL_DOMAIN ?? 'example.com'
  await page.goto('/inscription')
  await page.getByLabel('Prénom').fill('Testeur')
  await page.getByLabel('Email').fill(`e2e-v2-${id}@${domain}`)
  await page.getByLabel('Mot de passe').fill('motdepasse-e2e')
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(page.getByRole('heading', { name: 'Bonjour Testeur' })).toBeVisible()
}

test('import CSV → message WhatsApp → perdue avec raison → objectif sur le tableau de bord', async ({
  page,
}) => {
  // WhatsApp s'ouvre dans un nouvel onglet : on l'intercepte.
  await page.addInitScript(() => {
    ;(window as unknown as { opened: string[] }).opened = []
    window.open = (url) => {
      ;(window as unknown as { opened: string[] }).opened.push(String(url))
      return null
    }
  })
  await signUp(page)

  // 1. Import CSV
  await page.goto('/contacts')
  await page.getByRole('button', { name: 'Importer' }).click()
  const importDialog = page.getByRole('dialog', { name: 'Importer des contacts' })
  await importDialog.getByLabel('Fichier CSV').setInputFiles({
    name: 'clients.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('Nom;Téléphone;Source\nSarra CSV;20123456;Instagram\nNour CSV;;LinkedIn\n'),
  })
  await importDialog.getByRole('button', { name: 'Importer 2 contacts' }).click()
  await expect(page.getByText('2 contacts importés.')).toBeVisible()
  await expect(page.getByText('Sarra CSV')).toBeVisible()

  // 2. Opportunité pour Sarra
  await page.goto('/pipeline')
  await page.getByRole('button', { name: 'Nouvelle opportunité' }).first().click()
  const oppDialog = page.getByRole('dialog')
  await oppDialog.getByLabel('Nom du projet').fill('Refonte V2')
  await oppDialog.getByRole('combobox', { name: /Contact/ }).fill('Sarra CSV')
  await oppDialog
    .getByRole('option', { name: /Sarra CSV/ })
    .first()
    .click()
  await oppDialog.getByLabel('Montant').fill('2400')
  await oppDialog.getByRole('button', { name: 'Créer l’opportunité' }).click()
  await expect(oppDialog).toBeHidden()

  // 3. Message WhatsApp depuis la fiche, avec le modèle par défaut
  await page
    .getByRole('link', { name: /Refonte V2/ })
    .first()
    .click()
  await page
    .getByRole('button', { name: /WhatsApp/ })
    .first()
    .click()
  const message = page.getByRole('dialog', { name: 'Envoyer un WhatsApp' })
  await expect(message.getByLabel('Message')).toHaveValue(/Sarra/)
  await message.getByRole('button', { name: 'Ouvrir WhatsApp' }).click()
  await page
    .getByRole('dialog', { name: 'Prochaine relance' })
    .getByRole('button', { name: 'Enregistrer' })
    .click()
  await expect(page.getByText('Prochaine relance enregistrée.')).toBeVisible()
  const opened = await page.evaluate(() => (window as unknown as { opened: string[] }).opened)
  expect(opened[0]).toMatch(/^https:\/\/wa\.me\/21620123456\?text=/)

  // 4. Perdue avec la raison « Trop cher »
  await page.getByRole('button', { name: /^Étape : / }).click()
  await page.getByRole('menuitemradio', { name: /Perdu/ }).click()
  const lost = page.getByRole('dialog', { name: 'Marquer comme perdue ?' })
  await lost.getByRole('radio', { name: 'Trop cher' }).click()
  await lost.getByRole('button', { name: 'Marquer perdu' }).click()
  await expect(page.getByText('Perdue · Trop cher')).toBeVisible()

  // 5. Objectif puis tableau de bord
  await page.goto('/reglages')
  const goal = page.getByRole('region', { name: 'Objectif et charges' })
  await goal.getByLabel(/Objectif mensuel/).fill('6000')
  await goal.getByLabel(/Charges mensuelles/).fill('2000')
  await goal.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByText('Objectif enregistré.')).toBeVisible()
  await page.goto('/tableau-de-bord')
  await expect(page.getByRole('progressbar', { name: 'Objectif du mois' })).toBeVisible()
})

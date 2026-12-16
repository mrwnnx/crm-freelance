import { expect, test, type Page } from '@playwright/test'

/** Parcours de docs/SPEC_MVP.md §8, contre une base Supabase de test. */
test.skip(
  !process.env.E2E_SUPABASE_URL || !process.env.E2E_SUPABASE_ANON_KEY,
  'Base de test absente : définis E2E_SUPABASE_URL et E2E_SUPABASE_ANON_KEY.',
)

/** Date locale au format YYYY-MM-DD, décalée de `days` jours. */
function localDate(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

async function signUp(page: Page) {
  const id = `${Date.now()}${Math.floor(Math.random() * 1000)}`
  const domain = process.env.E2E_EMAIL_DOMAIN ?? 'example.com'
  await page.goto('/inscription')
  await page.getByLabel('Prénom').fill('Testeur')
  await page.getByLabel('Email').fill(`e2e-${id}@${domain}`)
  await page.getByLabel('Mot de passe').fill('motdepasse-e2e')
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(page.getByRole('heading', { name: 'Bonjour Testeur' })).toBeVisible()
}

async function createContact(page: Page, name: string) {
  await page.goto('/contacts')
  await page.getByRole('button', { name: 'Nouveau contact' }).first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Nom').fill(name)
  await dialog.getByRole('button', { name: 'Créer le contact' }).click()
  await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
}

async function createOpportunity(
  page: Page,
  { title, contact, nextDate }: { title: string; contact: string; nextDate?: string },
) {
  await page.goto('/pipeline')
  await page.getByRole('button', { name: 'Nouvelle opportunité' }).first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Nom du projet').fill(title)
  await dialog.getByRole('combobox', { name: /Contact/ }).fill(contact)
  await dialog
    .getByRole('option', { name: new RegExp(contact) })
    .first()
    .click()
  if (nextDate) await dialog.getByLabel('Prochaine relance').fill(nextDate)
  await dialog.getByRole('button', { name: 'Créer l’opportunité' }).click()
  await expect(dialog).toBeHidden()
}

test('inscription → contact → opportunité → Gagné → le contact devient Client', async ({
  page,
}) => {
  await signUp(page)
  await createContact(page, 'Sarra Test')
  await createOpportunity(page, { title: 'Site vitrine E2E', contact: 'Sarra Test' })

  // Glisser-déposer au clavier : Espace pour saisir, flèche droite, Espace pour déposer.
  await page.goto('/pipeline')
  const card = page.getByRole('button', { name: 'Site vitrine E2E', exact: true })
  const announce = page.getByRole('status')
  const moveRight = async (stage: string) => {
    await card.focus()
    await page.keyboard.press('Space')
    await expect(announce).toContainText(/saisie|au-dessus/)
    // Laisse le tableau finir son défilement doux avant de changer de colonne.
    await page.waitForTimeout(300)
    await page.keyboard.press('ArrowRight')
    await expect(announce).toContainText(`au-dessus de ${stage}`)
    await page.keyboard.press('Space')
  }
  for (const stage of ['Premier échange', 'Devis envoyé', 'Négociation']) {
    await moveRight(stage)
    // Attendre l'enregistrement avant le déplacement suivant.
    await expect(page.getByText(`Déplacée vers « ${stage} ».`)).toBeVisible()
    await expect(
      page
        .getByRole('region', { name: new RegExp(`^${stage}`) })
        .getByText('Site vitrine E2E', { exact: true }),
    ).toBeVisible()
  }
  await moveRight('Gagné')
  await page
    .getByRole('dialog', { name: 'Marquer comme gagnée ?' })
    .getByRole('button', { name: 'Marquer gagné' })
    .click()
  await expect(page.getByText('Opportunité gagnée. Bravo !')).toBeVisible()

  await page.goto('/contacts')
  await expect(page.getByRole('row', { name: /Sarra Test/ }).getByText('Client')).toBeVisible()
})

test('relance en retard → Fait → nouvelle relance dans 3 jours', async ({ page }) => {
  await signUp(page)
  await createContact(page, 'Youssef Test')
  await createOpportunity(page, {
    title: 'Logo E2E',
    contact: 'Youssef Test',
    nextDate: localDate(-2),
  })

  await page.goto('/')
  const overdue = page.getByRole('region', { name: /En retard/ })
  await expect(overdue.getByText('Logo E2E', { exact: true })).toBeVisible()
  await overdue.getByRole('button', { name: /^Fait/ }).click()

  const dialog = page.getByRole('dialog', { name: 'Relance faite' })
  await expect(dialog.getByRole('radio', { name: 'Dans 3 jours' })).toBeChecked()
  await dialog.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByText('Échange enregistré.')).toBeVisible()
  await expect(page.getByText('Rien à relancer aujourd’hui')).toBeVisible()

  await page.goto('/pipeline')
  await page.getByRole('button', { name: 'Logo E2E', exact: true }).press('Enter')
  await expect(page.getByLabel('Prochaine relance')).toHaveValue(localDate(3))
})

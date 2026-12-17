import { en } from './en'
import { fr } from './fr'
import { browserLocale, getLocale, initialLocale, m, setLocale } from './index'

/** Chemins de toutes les feuilles (textes, fonctions, listes) d'un dictionnaire. */
function leaves(node: unknown, path = ''): [string, unknown][] {
  if (typeof node === 'object' && node !== null && !Array.isArray(node)) {
    return Object.entries(node).flatMap(([key, value]) =>
      leaves(value, path ? `${path}.${key}` : key),
    )
  }
  return [[path, node]]
}

describe('dictionnaires', () => {
  it('have exactly the same keys in French and English', () => {
    expect(leaves(en).map(([path]) => path)).toEqual(leaves(fr).map(([path]) => path))
  })

  it('have no empty text in English (except the French-only legal note)', () => {
    const empty = leaves(en).filter(([, value]) => value === '')
    expect(empty).toEqual([])
    expect(fr.legal.versionNote).toBe('')
    expect(en.legal.versionNote).toMatch(/French version/)
  })

  it('translate every text that is not a name or a code', () => {
    const same = leaves(en)
      .filter(([, value]) => typeof value === 'string')
      .filter(([path, value]) => value === leaves(fr).find(([p]) => p === path)?.[1])
      .map(([path]) => path)
    // Mots identiques en français et en anglais, noms propres, formats et coordonnées.
    const cognates = new Set([
      'CRM Freelance',
      'hello@thespace.academy',
      'Pipeline',
      'Contacts',
      'Contact',
      'Email',
      'Euro (€)',
      'Client',
      'Clients',
      'Prospect',
      'Prospects',
      'Instagram',
      'LinkedIn',
      'Facebook',
      'TikTok',
      'WhatsApp',
      'HH:mm',
      'Source',
      'Sources',
      'Notes',
      'Note',
      'Date',
      'Message',
      '—',
      '0',
      '20 123 456',
      '20 000 000',
      'Sarra Ben Ali',
      'Atelier Lina',
    ])
    expect(
      same.filter((path) => !cognates.has(String(leaves(en).find(([p]) => p === path)?.[1]))),
    ).toEqual([])
  })

  it('keep every {{variable}} of the default templates', () => {
    for (const [key, tpl] of Object.entries(fr.defaults.templates)) {
      const vars = (text: string) => [...text.matchAll(/\{\{\w+\}\}/g)].map((x) => x[0]).sort()
      const target = en.defaults.templates[key as keyof typeof en.defaults.templates]
      expect(vars(target.body)).toEqual(vars(tpl.body))
    }
  })

  it('give functions the same behaviour (plurals)', () => {
    expect(en.contacts.count(0)).not.toBe('')
    expect(en.contacts.count(1)).toMatch(/1 contact\b/)
    expect(en.contacts.count(2)).toMatch(/2 contacts/)
  })
})

describe('langue courante', () => {
  afterEach(() => setLocale('fr'))

  it('follows the language with module-level aliases', () => {
    const t = m.nav
    expect(t.contacts).toBe(fr.nav.contacts)
    setLocale('en')
    expect(t.contacts).toBe(en.nav.contacts)
    expect(Object.keys(m.sources)).toEqual(Object.keys(fr.sources))
  })

  it('updates <html lang dir> and the browser copy', () => {
    setLocale('en')
    expect(getLocale()).toBe('en')
    expect(document.documentElement.lang).toBe('en')
    expect(document.documentElement.dir).toBe('ltr')
    expect(localStorage.getItem('crm-language')).toBe('en')
  })

  it('starts from the saved language, else the browser one, else French', () => {
    expect(initialLocale('en', ['fr-FR'])).toBe('en')
    expect(initialLocale(null, ['en-GB', 'fr'])).toBe('en')
    expect(initialLocale('xx', ['de-DE'])).toBe('fr')
    expect(browserLocale(['de', 'fr-CA'])).toBe('fr')
  })
})

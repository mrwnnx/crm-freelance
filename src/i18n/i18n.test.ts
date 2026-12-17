import { applyLanguage, browserLanguage, getLanguage, texts } from '@/i18n'

import { en } from './en'
import { fr } from './fr'

type Tree = Record<string, unknown>

/** Chemins et valeurs de toutes les feuilles (chaînes, fonctions, null). */
function leaves(tree: unknown, path = ''): [string, unknown][] {
  if (Array.isArray(tree)) return tree.flatMap((item, i) => leaves(item, `${path}[${i}]`))
  if (typeof tree === 'object' && tree !== null) {
    return Object.entries(tree as Tree).flatMap(([key, value]) =>
      leaves(value, path ? `${path}.${key}` : key),
    )
  }
  return [[path, tree]]
}

const catalogs = { fr, en }

describe('catalogues de textes', () => {
  it.each(Object.entries(catalogs))('%s : aucun texte vide', (_language, catalog) => {
    const empty = leaves(catalog).filter(([, value]) => value === '' || value === undefined)
    expect(empty).toEqual([])
  })

  it('en : mêmes clés et mêmes paramètres que fr', () => {
    const shape = (tree: unknown) =>
      leaves(tree).map(([path, value]) =>
        typeof value === 'function' ? `${path}(${value.length})` : path,
      )
    // Les pages légales ont leurs propres sections ; leur forme est vérifiée par le type.
    const withoutLegal = (catalog: object) => ({ ...catalog, legal: null })
    expect(shape(withoutLegal(en))).toEqual(shape(withoutLegal(fr)))
  })

  it('en : pas de texte resté en français', () => {
    const french = /[éèêàùçœ]|\b(le|la|les|des|une|pour|avec|ton|tes)\b/i
    const leftovers = leaves({ ...en, legal: null })
      .filter(([, value]) => typeof value === 'string' && french.test(value))
      .map(([path]) => path)
    expect(leftovers).toEqual([])
  })

  it('en : les fonctions renvoient de l’anglais', () => {
    expect(en.contacts.count(2)).toBe('2 contacts')
    expect(en.today.summary(2, 1)).toBe('2 overdue follow-ups, 1 for today')
    expect(en.pwa.notificationBody(1, 0)).toBe('1 overdue follow-up.')
  })

  it('les pages légales traduites rappellent que la version française fait foi', () => {
    expect(fr.legal.translationNotice).toBeNull()
    expect(en.legal.translationNotice).toMatch(/French version/)
    expect(en.legal.terms.sections).toHaveLength(fr.legal.terms.sections.length)
    expect(en.legal.privacy.sections).toHaveLength(fr.legal.privacy.sections.length)
    expect(en.legal.notice.sections).toHaveLength(fr.legal.notice.sections.length)
  })
})

describe('textes par défaut de la base', () => {
  const sql = Object.values(
    import.meta.glob<string>('/supabase/migrations/*.sql', {
      query: '?raw',
      import: 'default',
      eager: true,
    }),
  ).join('\n')
  const quoted = (value: string) => `'${value.replace(/'/g, "''")}'`

  it('les étapes françaises sont celles créées par la base', () => {
    for (const name of Object.values(fr.defaults.stages)) expect(sql).toContain(quoted(name))
  })

  it('les modèles français sont ceux créés par la base', () => {
    for (const tpl of Object.values(fr.defaults.templates)) {
      expect(sql).toContain(quoted(tpl.name))
      expect(sql).toContain(quoted(tpl.body))
      if (tpl.subject) expect(sql).toContain(quoted(tpl.subject))
    }
  })
})

describe('changement de langue', () => {
  it('garde les mêmes objets : `const t = texts.x` suit la langue', () => {
    const t = texts.pipeline
    expect(t.add).toBe('Ajouter')
    applyLanguage('en')
    expect(getLanguage()).toBe('en')
    expect(t.add).toBe('Add')
    expect(texts.nav.overdueBadge(2)).toBe('2 overdue follow-ups')
    expect(document.documentElement.lang).toBe('en')
    expect(document.documentElement.dir).toBe('ltr')
    applyLanguage('fr')
    expect(t.add).toBe('Ajouter')
    expect(document.documentElement.lang).toBe('fr')
  })

  it('choisit la langue du navigateur si elle est proposée, sinon le français', () => {
    expect(browserLanguage(['en-GB', 'fr'])).toBe('en')
    expect(browserLanguage(['fr-TN'])).toBe('fr')
    expect(browserLanguage(['de-DE', 'en-US'])).toBe('en')
    expect(browserLanguage(['de-DE'])).toBe('fr')
    expect(browserLanguage([])).toBe('fr')
  })
})

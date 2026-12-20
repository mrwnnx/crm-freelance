import { ar } from '@/i18n/ar'
import { en } from '@/i18n/en'
import { fr } from '@/i18n/fr'

import {
  chunk,
  contactsToCsv,
  CSV_MAX_ROWS,
  detectDelimiter,
  guessMapping,
  parseCsv,
  parseSource,
  planImport,
  templateCsv,
} from './csv.js'

describe('detectDelimiter / parseCsv', () => {
  it('detects ; and , outside quotes', () => {
    expect(detectDelimiter('Nom;Email\nA;b')).toBe(';')
    expect(detectDelimiter('Nom,Email;x\nA,b')).toBe(',')
    expect(detectDelimiter('"a;b;c",d\r\n1,2')).toBe(',')
  })

  it('parses quotes, escaped quotes, newlines, CRLF and a BOM', () => {
    const text = '\uFEFFNom;Notes\r\n"Ben Ali, Sarra";"Dit ""bonjour""\nle matin"\r\n\r\nNour;\n'
    expect(parseCsv(text)).toEqual([
      ['Nom', 'Notes'],
      ['Ben Ali, Sarra', 'Dit "bonjour"\nle matin'],
      ['Nour', ''],
    ])
  })

  it('keeps a last line without newline', () => {
    expect(parseCsv('a,b\nc,d')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ])
    expect(parseCsv('a,b\nc,')).toEqual([
      ['a', 'b'],
      ['c', ''],
    ])
    expect(parseCsv('')).toEqual([])
  })
})

describe('guessMapping / parseSource', () => {
  it('maps common French and English headers', () => {
    expect(
      guessMapping(['Nom', 'Société', 'Tél.', 'E-mail', 'Origine', 'Commentaire', 'X']),
    ).toEqual({ name: 0, company: 1, phone: 2, email: 3, source: 4, notes: 5 })
    expect(guessMapping(['Name', 'Mobile', 'Phone'])).toEqual({ name: 0, phone: 1 })
  })

  it('recognises sources and falls back to autre', () => {
    expect(parseSource('Insta')).toBe('instagram')
    expect(parseSource('Bouche-à-oreille')).toBe('bouche_a_oreille')
    expect(parseSource('Site web')).toBe('site_web')
    expect(parseSource('Pigeon voyageur')).toBe('autre')
  })
})

describe('planImport', () => {
  const mapping = { name: 0, phone: 1, email: 2, source: 3 }
  it('skips nameless rows and duplicates from the base and the file', () => {
    const plan = planImport({
      rows: [
        ['Sarra', '20 123 456', 'SARRA@ex.tn', 'LinkedIn'],
        ['', '22000000', '', ''],
        ['Nour', '+216 20 123 456', '', ''],
        ['Amine', '', 'amine@ex.tn', ''],
        ['Amine bis', '', 'Amine@Ex.tn', ''],
        ['Leila', '99 888 777', '', 'Salon'],
        ['Karim', '1234', '', ''],
        ['Karim 2', '12-34', '', ''],
        ['Mehdi'],
      ],
      mapping,
      existing: [
        { email: 'sarra@ex.tn', phone: null },
        { email: null, phone: '55 555 555' },
      ],
      countryCode: '216',
    })
    expect(plan.skipped).toBe(1)
    expect(plan.duplicates).toBe(3)
    expect(plan.overLimit).toBe(0)
    expect(plan.contacts).toEqual([
      {
        name: 'Nour',
        company: null,
        phone: '+216 20 123 456',
        email: null,
        source: 'autre',
        notes: null,
      },
      {
        name: 'Amine',
        company: null,
        phone: null,
        email: 'amine@ex.tn',
        source: 'autre',
        notes: null,
      },
      {
        name: 'Leila',
        company: null,
        phone: '99 888 777',
        email: null,
        source: 'evenement',
        notes: null,
      },
      { name: 'Karim', company: null, phone: '1234', email: null, source: 'autre', notes: null },
      { name: 'Mehdi', company: null, phone: null, email: null, source: 'autre', notes: null },
    ])
  })

  it('caps the import at 2 000 rows', () => {
    const rows = Array.from({ length: CSV_MAX_ROWS + 3 }, (_, i) => [`C${i}`])
    const plan = planImport({ rows, mapping: { name: 0 }, existing: [], countryCode: '216' })
    expect(plan.contacts).toHaveLength(CSV_MAX_ROWS)
    expect(plan.overLimit).toBe(3)
  })
})

const FR = fr.csv
const EN = en.csv

describe('templateCsv / chunk', () => {
  it.each([
    ['fr', FR],
    ['en', EN],
    ['ar', ar.csv],
  ])('provides a template that maps itself (%s)', (_language, csv) => {
    const [headers] = parseCsv(templateCsv(csv.headers, csv.sample))
    expect(guessMapping(headers ?? [])).toEqual({
      name: 0,
      company: 1,
      phone: 2,
      email: 3,
      source: 4,
      notes: 5,
    })
  })
  it('keeps the French template unchanged', () => {
    expect(templateCsv(FR.headers, FR.sample)).toBe(
      'Nom;Entreprise;Téléphone;Email;Source;Notes\r\n' +
        'Nadia Exemple;Mon entreprise;20 000 000;nadia@exemple.tn;Instagram;À relancer en janvier\r\n',
    )
  })
  it('recognises English source labels', () => {
    expect(parseSource('Word of mouth')).toBe('bouche_a_oreille')
    expect(parseSource('Website')).toBe('site_web')
    expect(parseSource('Event')).toBe('evenement')
    expect(parseSource('Bouche-à-oreille')).toBe('bouche_a_oreille')
  })
  it('recognises every Arabic source label', () => {
    for (const [source, label] of Object.entries(ar.sources)) {
      expect(parseSource(label)).toBe(source)
    }
  })
  it('maps Arabic headers', () => {
    expect(
      guessMapping(['الاسم', 'الشركة', 'الهاتف', 'البريد الإلكتروني', 'المصدر', 'ملاحظات']),
    ).toEqual({
      name: 0,
      company: 1,
      phone: 2,
      email: 3,
      source: 4,
      notes: 5,
    })
  })
  it('splits in batches', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
  })
})

describe('contactsToCsv', () => {
  it('writes a header and one line per contact, escaping when needed', () => {
    const csv = contactsToCsv(
      [
        {
          name: 'Sarra Ben Ali',
          company: 'Atelier; Lina',
          phone: '20 123 456',
          email: null,
          source: 'Instagram',
          status: 'Client',
          notes: 'Dit "oui"\nen janvier',
        },
      ],
      FR.headers,
    )
    expect(csv).toBe(
      'Nom;Entreprise;Téléphone;Email;Source;Statut;Notes\r\n' +
        'Sarra Ben Ali;"Atelier; Lina";20 123 456;;Instagram;Client;"Dit ""oui""\nen janvier"\r\n',
    )
  })

  it('can be read back by the importer', () => {
    const csv = contactsToCsv(
      [
        {
          name: 'Youssef',
          company: null,
          phone: null,
          email: 'y@ex.tn',
          source: 'LinkedIn',
          status: 'Prospect',
          notes: null,
        },
      ],
      EN.headers,
    )
    const rows = parseCsv(csv)
    expect(rows[0]).toEqual(['Name', 'Company', 'Phone', 'Email', 'Source', 'Status', 'Notes'])
    expect(guessMapping(rows[0]!)).toMatchObject({ name: 0, email: 3, source: 4, notes: 6 })
    expect(rows[1]).toEqual(['Youssef', '', '', 'y@ex.tn', 'LinkedIn', 'Prospect', ''])
  })
})

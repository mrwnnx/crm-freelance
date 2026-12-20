import {
  firstWord,
  insertVariable,
  mailtoUrl,
  messageSummary,
  movePositions,
  renderTemplate,
  templateValues,
  whatsappMessageUrl,
} from './templates.js'

const NNBSP = '\u202f'

const ctx = {
  contactName: '  Sarra Ben Ali ',
  company: 'Atelier Lina',
  projectTitle: 'Refonte site',
  amountMinor: 2_400_000,
  currency: 'TND',
  myFirstName: 'Marwen',
}

describe('firstWord', () => {
  it('takes the first word', () => {
    expect(firstWord(' Sarra Ben Ali')).toBe('Sarra')
    expect(firstWord('')).toBe('')
  })
})

describe('templateValues', () => {
  it('fills every variable', () => {
    expect(templateValues(ctx)).toEqual({
      prenom: 'Sarra',
      nom_complet: 'Sarra Ben Ali',
      entreprise: 'Atelier Lina',
      projet: 'Refonte site',
      montant: `2${NNBSP}400${NNBSP}DT`,
      mon_prenom: 'Marwen',
    })
  })

  it('uses empty strings for missing values', () => {
    expect(templateValues({ contactName: 'Amine' })).toEqual({
      prenom: 'Amine',
      nom_complet: 'Amine',
      entreprise: '',
      projet: '',
      montant: '',
      mon_prenom: '',
    })
    expect(templateValues({ contactName: 'A', amountMinor: 0, currency: 'TND' }).montant).toBe('')
  })
})

describe('renderTemplate', () => {
  it('replaces known variables, keeps unknown ones', () => {
    expect(
      renderTemplate('Bonjour {{prenom}}, devis {{ projet }} : {{montant}}. {{autre}}', ctx),
    ).toBe(`Bonjour Sarra, devis Refonte site : 2${NNBSP}400${NNBSP}DT. {{autre}}`)
  })

  it('cleans up after empty variables', () => {
    expect(
      renderTemplate('Bonjour {{prenom}} {{entreprise}}, le devis ({{montant}}) est prêt .', {
        contactName: 'Amine',
      }),
    ).toBe('Bonjour Amine, le devis est prêt.')
  })

  it('keeps line breaks', () => {
    expect(renderTemplate('Bonjour {{prenom}},\n\n{{mon_prenom}}', ctx)).toBe(
      'Bonjour Sarra,\n\nMarwen',
    )
  })
})

describe('whatsappMessageUrl', () => {
  it('builds a wa.me link with the encoded text', () => {
    expect(whatsappMessageUrl('20 123 456', '216', 'Salut & bravo ?')).toBe(
      'https://wa.me/21620123456?text=Salut%20%26%20bravo%20%3F',
    )
  })

  it('returns null for an unusable number', () => {
    expect(whatsappMessageUrl('12', '216', 'x')).toBeNull()
  })
})

describe('mailtoUrl', () => {
  it('encodes subject and body', () => {
    expect(mailtoUrl(' a@b.tn ', 'Devis : OK', 'Ligne 1\nLigne 2')).toBe(
      'mailto:a@b.tn?subject=Devis%20%3A%20OK&body=Ligne%201%0ALigne%202',
    )
  })

  it('omits empty parts', () => {
    expect(mailtoUrl('a@b.tn', '', '')).toBe('mailto:a@b.tn')
    expect(mailtoUrl('a@b.tn', '', 'x')).toBe('mailto:a@b.tn?body=x')
  })
})

describe('messageSummary', () => {
  it('flattens and truncates', () => {
    expect(messageSummary('Bonjour\n\n  Sarra')).toBe('Bonjour Sarra')
    expect(messageSummary('abcdef ghij', 8)).toBe('abcdef…')
  })
})

describe('movePositions', () => {
  const items = [
    { id: 'a', position: 0 },
    { id: 'c', position: 5 },
    { id: 'b', position: 1 },
  ]

  it('moves an item up and renumbers', () => {
    expect(movePositions(items, 'b', -1)).toEqual([
      { id: 'b', position: 0 },
      { id: 'a', position: 1 },
      { id: 'c', position: 2 },
    ])
  })

  it('moves an item down and renumbers gaps', () => {
    expect(movePositions(items, 'b', 1)).toEqual([
      { id: 'c', position: 1 },
      { id: 'b', position: 2 },
    ])
  })

  it('does nothing at the edges or for an unknown id', () => {
    expect(movePositions(items, 'a', -1)).toEqual([])
    expect(movePositions(items, 'c', 1)).toEqual([])
    expect(movePositions(items, 'z', 1)).toEqual([])
  })
})

describe('insertVariable', () => {
  it('inserts at the cursor, replacing the selection', () => {
    expect(insertVariable('Bonjour !', 8, 8, 'prenom')).toEqual({
      text: 'Bonjour {{prenom}}!',
      cursor: 18,
    })
    expect(insertVariable('Bonjour X', 8, 9, 'prenom')).toEqual({
      text: 'Bonjour {{prenom}}',
      cursor: 18,
    })
  })

  it('clamps out-of-range positions', () => {
    expect(insertVariable('ab', 10, 2, 'projet')).toEqual({ text: 'ab{{projet}}', cursor: 12 })
  })
})

describe('template variables in English', () => {
  it('replaces the English variable names too', () => {
    expect(
      renderTemplate('Hello {{first_name}} ({{amount}}) — {{my_first_name}}', {
        contactName: 'Sarra Ben Ali',
        amountMinor: 2_400_000,
        currency: 'TND',
        myFirstName: 'Marwen',
        locale: 'en-US',
      }),
    ).toBe('Hello Sarra (2,400\u202fDT) — Marwen')
  })
})

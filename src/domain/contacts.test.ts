import {
  countOpenOpportunities,
  findDuplicate,
  findLikelyDuplicate,
  formatPhoneForStorage,
  matchesContactSearch,
  normalizeText,
} from './contacts.js'

const sarra = {
  id: '1',
  name: 'Sarra Ben Ali',
  company: 'Atelier Lina',
  phone: '+216 20 123 456',
  email: 'Sarra@AtelierLina.tn',
}
const hatem = { id: '2', name: 'Hatem Kallel', company: null, phone: null, email: null }

describe('contacts domain', () => {
  it('normalizes text', () => {
    expect(normalizeText('  Événement ')).toBe('evenement')
  })

  it('searches by name, company, email and phone digits', () => {
    expect(matchesContactSearch(sarra, '')).toBe(true)
    expect(matchesContactSearch(sarra, 'sarra')).toBe(true)
    expect(matchesContactSearch(sarra, 'lina')).toBe(true)
    expect(matchesContactSearch(sarra, 'atelierlina.tn')).toBe(true)
    expect(matchesContactSearch(sarra, '123 456')).toBe(true)
    expect(matchesContactSearch(sarra, '12')).toBe(false)
    expect(matchesContactSearch(hatem, '2016')).toBe(false)
    expect(matchesContactSearch(sarra, 'zina')).toBe(false)
  })

  it('formats phones for storage', () => {
    expect(formatPhoneForStorage('20445118', '216')).toBe('+216 20 445 118')
    expect(formatPhoneForStorage(' 20 445 118 ', '216')).toBe('+216 20 445 118')
    expect(formatPhoneForStorage('+33  6 12 34 56 78', '216')).toBe('+33 6 12 34 56 78')
    expect(formatPhoneForStorage('   ', '216')).toBeNull()
  })

  it('finds duplicates by email or normalized phone', () => {
    const list = [sarra, hatem]
    expect(findDuplicate(list, { email: 'sarra@atelierlina.tn ' }, '216')).toEqual({
      contact: sarra,
      field: 'email',
    })
    expect(findDuplicate(list, { phone: '20123456' }, '216')).toEqual({
      contact: sarra,
      field: 'phone',
    })
    expect(findDuplicate(list, { phone: '20123456' }, '216', '1')).toBeNull()
    expect(findDuplicate(list, { email: '', phone: '' }, '216')).toBeNull()
    expect(findDuplicate(list, { email: 'autre@x.tn', phone: '99 999 999' }, '216')).toBeNull()
  })

  it('counts open opportunities', () => {
    expect(
      countOpenOpportunities([
        { stage: { kind: 'open' } },
        { stage: { kind: 'won' } },
        { stage: null },
        { stage: { kind: 'open' } },
      ]),
    ).toBe(2)
  })
})

describe('findLikelyDuplicate', () => {
  const base = { email: null, phone: null }
  const list = [
    { id: '1', name: 'Sarra Ben Ali', company: 'Atelier Lina', ...base },
    { id: '2', name: 'Karim', company: null, email: 'k@x.tn', phone: '+216 20 445 118' },
  ]
  it('uses the email and the phone first', () => {
    expect(findLikelyDuplicate(list, { name: 'Autre', email: 'K@x.tn' }, '216')?.field).toBe(
      'email',
    )
    expect(findLikelyDuplicate(list, { name: 'Autre', phone: '20445118' }, '216')?.field).toBe(
      'phone',
    )
  })
  it('matches the same name and company, ignoring case, accents and spaces', () => {
    expect(
      findLikelyDuplicate(list, { name: ' sarra  ben ali', company: 'atelier LINA' }, '216'),
    ).toEqual({ contact: list[0], field: 'name' })
    expect(findLikelyDuplicate(list, { name: 'KARIM' }, '216')?.contact.id).toBe('2')
  })
  it('keeps homonyms from another company', () => {
    expect(findLikelyDuplicate(list, { name: 'Sarra Ben Ali', company: 'Autre' }, '216')).toBeNull()
    expect(findLikelyDuplicate(list, { name: 'Sarra Ben Ali' }, '216')).toBeNull()
    expect(findLikelyDuplicate(list, { name: '  ' }, '216')).toBeNull()
  })
})

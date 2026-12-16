import { getInitials } from './initials'

describe('getInitials', () => {
  it('takes the first letters of the first two words', () => {
    expect(getInitials('Sarra Ben Ali')).toBe('SB')
    expect(getInitials('  nour   haddad ')).toBe('NH')
  })

  it('uses two letters of a single word', () => {
    expect(getInitials('Marwen')).toBe('MA')
    expect(getInitials('')).toBe('')
  })
})

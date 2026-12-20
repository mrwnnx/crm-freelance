import { contactStatus } from './contactStatus.js'

describe('contactStatus', () => {
  it('is prospect without a won opportunity', () => {
    expect(contactStatus([])).toBe('prospect')
    expect(contactStatus(['open', 'lost'])).toBe('prospect')
  })

  it('is client with at least one won opportunity', () => {
    expect(contactStatus(['open', 'won'])).toBe('client')
    expect(contactStatus(new Set(['won'] as const))).toBe('client')
  })
})

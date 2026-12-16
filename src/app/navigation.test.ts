import { followUpNav, isNavItemActive, settingsNav } from './navigation'

const [today, pipeline, contacts] = followUpNav as [
  (typeof followUpNav)[number],
  (typeof followUpNav)[number],
  (typeof followUpNav)[number],
]

describe('isNavItemActive', () => {
  it('matches "/" only exactly', () => {
    expect(isNavItemActive(today, '/')).toBe(true)
    expect(isNavItemActive(today, '/pipeline')).toBe(false)
  })

  it('matches sub-routes', () => {
    expect(isNavItemActive(contacts, '/contacts')).toBe(true)
    expect(isNavItemActive(contacts, '/contacts/42')).toBe(true)
    expect(isNavItemActive(contacts, '/contactsxyz')).toBe(false)
  })

  it('highlights Pipeline on an opportunity page', () => {
    expect(isNavItemActive(pipeline, '/opportunites/7')).toBe(true)
    expect(isNavItemActive(settingsNav, '/opportunites/7')).toBe(false)
  })
})

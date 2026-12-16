import { cn } from './utils'

describe('cn', () => {
  it('keeps a custom text size next to a text colour', () => {
    expect(cn('text-title-2 text-fg')).toBe('text-title-2 text-fg')
    expect(cn('text-caption text-fg-secondary')).toBe('text-caption text-fg-secondary')
  })

  it('lets the last size win', () => {
    expect(cn('text-body', 'text-small')).toBe('text-small')
  })
})

import {
  formatDayMonth,
  formatFullDate,
  formatLongDate,
  formatRelativeDay,
  formatShortDate,
} from './format'
import { formatMoney } from './format'
import { applyLanguage } from '@/i18n'

describe('format', () => {
  it('formats dates in French', () => {
    expect(formatShortDate('2026-12-17')).toBe('Jeu. 17 déc.')
    expect(formatDayMonth('2026-12-12')).toBe('12 déc.')
    expect(formatLongDate('2026-12-02')).toBe('2 déc. 2026')
    expect(formatFullDate('2026-12-16')).toBe('Mercredi 16 décembre 2026')
  })

  it('formats relative days', () => {
    const today = '2026-12-16'
    expect(formatRelativeDay(new Date(2026, 11, 16, 9).toISOString(), today)).toBe('Aujourd’hui')
    expect(formatRelativeDay(new Date(2026, 11, 15, 23).toISOString(), today)).toBe('Hier')
    expect(formatRelativeDay(new Date(2026, 11, 13, 10).toISOString(), today)).toBe(
      'Il y a 3 jours',
    )
    expect(formatRelativeDay(new Date(2026, 11, 1, 10).toISOString(), today)).toBe('1 déc.')
  })
})

describe('format (arabe)', () => {
  afterEach(() => applyLanguage('fr'))

  it('garde les chiffres 0-9 et isole les montants', () => {
    applyLanguage('ar')
    expect(formatShortDate('2026-12-17')).not.toMatch(/[\u0660-\u0669\u06f0-\u06f9]/)
    expect(formatShortDate('2026-12-17')).toContain('17')
    const money = formatMoney(2_400_000, 'TND')
    expect(money.startsWith('\u2066')).toBe(true)
    expect(money.endsWith('\u2069')).toBe(true)
    expect(money).toContain('2,400')
  })
})

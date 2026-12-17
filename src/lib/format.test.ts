import {
  formatDayMonth,
  formatFullDate,
  formatLongDate,
  formatRelativeDay,
  formatShortDate,
  formatMoney,
  formatNumber,
  formatPercent,
  minorToInput,
  parseAmount,
} from './format'
import { setLocale } from '@/i18n'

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

  it('follows the English interface', () => {
    setLocale('en')
    expect(formatShortDate('2026-12-17')).toBe('Thu, Dec 17')
    expect(formatLongDate('2026-12-02')).toBe('Dec 2, 2026')
    expect(formatFullDate('2026-12-16')).toBe('Wednesday, December 16, 2026')
    expect(formatMoney(2_400_000, 'TND').replace(/\u202f/g, ' ')).toBe('2,400 DT')
    expect(formatPercent(0.4)).toBe('40%')
    expect(parseAmount('6,000', 'TND')).toBe(6_000_000)
    expect(minorToInput(2_400_500, 'TND')).toBe('2400.5')
    expect(formatNumber(6000)).toBe('6,000')
    setLocale('fr')
    expect(formatPercent(0.4).replace(/\s/g, ' ')).toBe('40 %')
  })
})

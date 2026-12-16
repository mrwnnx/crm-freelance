import {
  formatDayMonth,
  formatFullDate,
  formatLongDate,
  formatRelativeDay,
  formatShortDate,
} from './format'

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

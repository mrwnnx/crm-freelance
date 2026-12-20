import {
  addMonths,
  addDays,
  daysOverdue,
  diffDays,
  followUpBucket,
  parseDateString,
  suggestNextDate,
  toDateString,
  todayString,
} from './followUp.js'

describe('followUp', () => {
  const today = '2026-12-16'

  it('buckets follow-up dates', () => {
    expect(followUpBucket(null, today)).toBe('none')
    expect(followUpBucket('2026-12-13', today)).toBe('overdue')
    expect(followUpBucket('2026-12-15', today)).toBe('overdue')
    expect(followUpBucket('2026-12-16', today)).toBe('today')
    expect(followUpBucket('2026-12-17', today)).toBe('upcoming')
    expect(followUpBucket('2026-12-23', today)).toBe('upcoming')
    expect(followUpBucket('2026-12-24', today)).toBe('later')
  })

  it('crosses month and year boundaries', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(followUpBucket('2027-01-05', '2026-12-30')).toBe('upcoming')
    expect(followUpBucket('2026-11-30', '2026-12-01')).toBe('overdue')
    expect(diffDays('2026-10-24', '2026-10-26')).toBe(2) // changement d'heure fin octobre
  })

  it('counts overdue days', () => {
    expect(daysOverdue('2026-12-13', today)).toBe(3)
    expect(daysOverdue('2026-12-15', today)).toBe(1)
    expect(daysOverdue('2026-12-20', today)).toBe(0)
  })

  it('suggests the next date', () => {
    expect(suggestNextDate(today, 3)).toBe('2026-12-19')
  })

  it('uses the local day around midnight', () => {
    expect(toDateString(new Date(2026, 11, 16, 23, 59, 59))).toBe('2026-12-16')
    expect(toDateString(new Date(2026, 11, 17, 0, 0, 1))).toBe('2026-12-17')
    expect(todayString(new Date(2026, 0, 5, 0, 0))).toBe('2026-01-05')
    expect(typeof todayString()).toBe('string')
  })

  it('parses date strings to local midnight', () => {
    const d = parseDateString('2026-12-17')
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 11, 17, 0])
  })

  it('rejects malformed dates', () => {
    expect(() => addDays('17/12/2026', 1)).toThrow('Date invalide')
  })
})

describe('addMonths', () => {
  it('keeps the day and clamps to the end of the month', () => {
    expect(addMonths('2026-12-17', 6)).toBe('2027-06-17')
    expect(addMonths('2026-08-31', 6)).toBe('2027-02-28')
    expect(addMonths('2027-08-31', 6)).toBe('2028-02-29')
    expect(addMonths('2026-03-15', -3)).toBe('2025-12-15')
  })
  it('rejects an invalid date', () => {
    expect(() => addMonths('17/12/2026', 1)).toThrow('Date invalide')
  })
})

import { installPlatform, shouldShowDailyReminder } from './reminders.js'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15'
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15'
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/130.0'

describe('installPlatform', () => {
  it('detects an installed app first', () => {
    expect(installPlatform({ userAgent: IPHONE, standalone: true })).toBe('installed')
  })
  it('detects iPhone and iPadOS', () => {
    expect(installPlatform({ userAgent: IPHONE, standalone: false })).toBe('ios')
    expect(installPlatform({ userAgent: MAC, standalone: false, maxTouchPoints: 5 })).toBe('ios')
  })
  it('treats the rest as installable through the browser', () => {
    expect(installPlatform({ userAgent: MAC, standalone: false })).toBe('other')
    expect(installPlatform({ userAgent: ANDROID, standalone: false, maxTouchPoints: 5 })).toBe(
      'other',
    )
  })
})

describe('shouldShowDailyReminder', () => {
  const base = {
    enabled: true,
    permission: 'granted' as const,
    lastShown: '2026-12-16',
    today: '2026-12-17',
    overdue: 1,
    dueToday: 0,
  }
  it('shows once a day when there is something to follow up', () => {
    expect(shouldShowDailyReminder(base)).toBe(true)
    expect(shouldShowDailyReminder({ ...base, overdue: 0, dueToday: 2, lastShown: null })).toBe(
      true,
    )
    expect(shouldShowDailyReminder({ ...base, lastShown: '2026-12-17' })).toBe(false)
  })
  it('stays quiet when disabled, not allowed or nothing to do', () => {
    expect(shouldShowDailyReminder({ ...base, enabled: false })).toBe(false)
    expect(shouldShowDailyReminder({ ...base, permission: 'default' })).toBe(false)
    expect(shouldShowDailyReminder({ ...base, permission: 'unsupported' })).toBe(false)
    expect(shouldShowDailyReminder({ ...base, overdue: 0 })).toBe(false)
  })
})

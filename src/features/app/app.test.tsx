import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { addDays, todayString } from '@/domain/followUp'
import { listenForInstallPrompt } from '@/lib/pwa'
import { seedContact, seedOpportunity } from '@/test/fakeDb'
import { renderApp } from '@/test/renderApp'

class FakeNotification {
  static permission: NotificationPermission = 'default'
  static requestPermission = vi.fn(async (): Promise<NotificationPermission> => {
    FakeNotification.permission = 'granted'
    return FakeNotification.permission
  })
  static shown: { title: string; body?: string }[] = []
  readonly title: string
  constructor(title: string, options?: NotificationOptions) {
    this.title = title
    FakeNotification.shown.push({ title, body: options?.body })
  }
}

const setAppBadge = vi.fn(async () => undefined)
const clearAppBadge = vi.fn(async () => undefined)

beforeAll(() => listenForInstallPrompt())

beforeEach(() => {
  FakeNotification.permission = 'default'
  FakeNotification.shown = []
  vi.stubGlobal('Notification', FakeNotification)
  Object.assign(navigator, { setAppBadge, clearAppBadge })
  setAppBadge.mockClear()
  clearAppBadge.mockClear()
  localStorage.clear()
})

afterEach(() => vi.unstubAllGlobals())

function seedFollowUps() {
  const c = seedContact({ name: 'Sarra Ben Ali' })
  seedOpportunity({ title: 'A', contact_id: c.id, next_action_date: addDays(todayString(), -2) })
  seedOpportunity({ title: 'B', contact_id: c.id, next_action_date: todayString() })
}

describe('App reminders', () => {
  it('puts the overdue count on the app icon', async () => {
    seedFollowUps()
    renderApp('/')
    await waitFor(() => expect(setAppBadge).toHaveBeenCalledWith(1))
  })

  it('clears the badge when nothing is overdue', async () => {
    renderApp('/')
    await waitFor(() => expect(clearAppBadge).toHaveBeenCalled())
  })

  it('shows the daily reminder once a day when enabled', async () => {
    FakeNotification.permission = 'granted'
    localStorage.setItem('crm-daily-reminder', 'on')
    seedFollowUps()
    renderApp('/')
    await waitFor(() => expect(FakeNotification.shown).toHaveLength(1))
    expect(FakeNotification.shown[0]).toEqual({
      title: 'Tes relances du jour',
      body: '1 relance en retard, 1 pour aujourd’hui.',
    })
    expect(localStorage.getItem('crm-daily-reminder-last')).toBe(todayString())
  })

  it('stays quiet when the reminder is off', async () => {
    FakeNotification.permission = 'granted'
    seedFollowUps()
    renderApp('/')
    await waitFor(() => expect(setAppBadge).toHaveBeenCalled())
    expect(FakeNotification.shown).toHaveLength(0)
  })
})

describe('AppSection', () => {
  it('turns the daily reminder on after asking permission, then off', async () => {
    renderApp('/reglages')
    const region = await screen.findByRole('region', { name: 'Appli et rappels' })
    const toggle = within(region).getByRole('switch', { name: 'Rappel du jour' })
    expect(toggle).not.toBeChecked()

    await userEvent.click(toggle)
    expect(FakeNotification.requestPermission).toHaveBeenCalled()
    expect(toggle).toBeChecked()
    expect(localStorage.getItem('crm-daily-reminder')).toBe('on')

    await userEvent.click(toggle)
    expect(toggle).not.toBeChecked()
    expect(localStorage.getItem('crm-daily-reminder')).toBeNull()
  })

  it('explains when notifications are blocked', async () => {
    FakeNotification.requestPermission.mockImplementationOnce(async () => 'denied')
    renderApp('/reglages')
    const region = await screen.findByRole('region', { name: 'Appli et rappels' })
    await userEvent.click(within(region).getByRole('switch', { name: 'Rappel du jour' }))
    expect(await within(region).findByText(/notifications sont bloquées/)).toBeInTheDocument()
  })

  it('offers the install button when the browser allows it', async () => {
    renderApp('/reglages')
    const region = await screen.findByRole('region', { name: 'Appli et rappels' })
    expect(within(region).getByText(/Ouvre le menu de ton navigateur/)).toBeInTheDocument()

    const prompt = vi.fn(async () => undefined)
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt,
      userChoice: Promise.resolve({ outcome: 'accepted' as const }),
    })
    act(() => {
      window.dispatchEvent(event)
    })
    await userEvent.click(within(region).getByRole('button', { name: 'Installer l’appli' }))
    expect(prompt).toHaveBeenCalled()
    expect(event.defaultPrevented).toBe(true)
    await waitFor(() =>
      expect(within(region).queryByRole('button', { name: 'Installer l’appli' })).toBeNull(),
    )
  })
})

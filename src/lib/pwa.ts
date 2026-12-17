/**
 * Petites fonctions navigateur pour l'appli installable (docs/SPEC_V2.md §3.2).
 * Toutes ignorent silencieusement ce que le navigateur ne sait pas faire.
 */
import { useSyncExternalStore } from 'react'

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferredPrompt: InstallPromptEvent | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** À appeler au démarrage : l'événement d'installation peut arriver avant les Réglages. */
export function listenForInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferredPrompt = event as InstallPromptEvent
    emit()
  })
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    emit()
  })
}

export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined)
  })
}

/** Vrai si le navigateur propose l'installation (Chrome, Edge, Android). */
export function useCanInstall(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => deferredPrompt !== null,
  )
}

export async function promptInstall(): Promise<boolean> {
  const event = deferredPrompt
  if (!event) return false
  await event.prompt()
  const { outcome } = await event.userChoice
  deferredPrompt = null
  emit()
  return outcome === 'accepted'
}

export function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean }
  return Boolean(nav.standalone) || window.matchMedia?.('(display-mode: standalone)').matches
}

/** Pastille sur l'icône de l'appli (0 = effacée). */
export function setAppBadge(count: number) {
  const nav = navigator as Navigator & {
    setAppBadge?: (n: number) => Promise<void>
    clearAppBadge?: () => Promise<void>
  }
  const result = count > 0 ? nav.setAppBadge?.(count) : nav.clearAppBadge?.()
  result?.catch(() => undefined)
}

export function notificationPermission(): NotificationPermission | 'unsupported' {
  return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission
}

export async function requestNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (typeof Notification === 'undefined') return 'unsupported'
  return Notification.requestPermission()
}

export async function showNotification(title: string, body: string) {
  const options: NotificationOptions = { body, icon: '/icons/icon-192.png', tag: 'daily-reminder' }
  try {
    const registration = await navigator.serviceWorker?.getRegistration()
    if (registration) await registration.showNotification(title, options)
    else new Notification(title, options)
  } catch {
    // Notification refusée ou non supportée : rien à faire.
  }
}

const REMINDER_KEY = 'crm-daily-reminder'
const REMINDER_LAST_KEY = 'crm-daily-reminder-last'

export const reminderStorage = {
  enabled: () => localStorage.getItem(REMINDER_KEY) === 'on',
  setEnabled: (on: boolean) =>
    on ? localStorage.setItem(REMINDER_KEY, 'on') : localStorage.removeItem(REMINDER_KEY),
  lastShown: () => localStorage.getItem(REMINDER_LAST_KEY),
  setLastShown: (date: string) => localStorage.setItem(REMINDER_LAST_KEY, date),
}

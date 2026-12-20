import type { DateString } from './followUp.js'

/** Plateforme vue par la carte « Installer l'appli ». */
export type InstallPlatform = 'installed' | 'ios' | 'other'

/** iPhone / iPad (y compris iPadOS qui se présente comme un Mac tactile). */
export function installPlatform(input: {
  userAgent: string
  standalone: boolean
  maxTouchPoints?: number
}): InstallPlatform {
  if (input.standalone) return 'installed'
  const ua = input.userAgent
  const iPadOs = /Macintosh/.test(ua) && (input.maxTouchPoints ?? 0) > 1
  return /iPhone|iPad|iPod/.test(ua) || iPadOs ? 'ios' : 'other'
}

/**
 * Rappel du jour (docs/SPEC_V2.md §3.2) : une seule fois par jour, à l'ouverture,
 * s'il y a des relances en retard ou prévues aujourd'hui, et si l'utilisateur l'a activé.
 */
export function shouldShowDailyReminder(input: {
  enabled: boolean
  permission: NotificationPermission | 'unsupported'
  lastShown: string | null
  today: DateString
  overdue: number
  dueToday: number
}): boolean {
  return (
    input.enabled &&
    input.permission === 'granted' &&
    input.lastShown !== input.today &&
    input.overdue + input.dueToday > 0
  )
}

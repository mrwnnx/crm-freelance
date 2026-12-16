import { CalendarCheck, Columns3, SlidersHorizontal, Users, type LucideIcon } from 'lucide-react'

import { fr } from '@/i18n/fr'

export type NavItem = {
  to: string
  label: string
  icon: LucideIcon
  /** Autres préfixes d'URL qui activent cet onglet (ex. fiches). */
  matches?: string[]
}

/** Section « Suivi » de la sidebar. « Pilotage » (Tableau de bord, Modèles) est masqué dans le MVP. */
export const followUpNav: NavItem[] = [
  { to: '/', label: fr.nav.today, icon: CalendarCheck },
  { to: '/pipeline', label: fr.nav.pipeline, icon: Columns3, matches: ['/opportunites'] },
  { to: '/contacts', label: fr.nav.contacts, icon: Users },
]

export const settingsNav: NavItem = {
  to: '/reglages',
  label: fr.nav.settings,
  icon: SlidersHorizontal,
}

/** Barre d'onglets mobile. */
export const mobileTabs: NavItem[] = [...followUpNav, settingsNav]

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  const prefixes = [item.to, ...(item.matches ?? [])]
  return prefixes.some((prefix) =>
    prefix === '/' ? pathname === '/' : pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

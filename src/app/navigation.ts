import {
  BarChart3,
  CalendarCheck,
  Columns3,
  SlidersHorizontal,
  Users,
  type LucideIcon,
} from 'lucide-react'

import { m } from '@/i18n'

export type NavItem = {
  to: string
  label: string
  icon: LucideIcon
  /** Libellé court de la barre d'onglets mobile. */
  shortLabel?: string
  /** Autres préfixes d'URL qui activent cet onglet (ex. fiches). */
  matches?: string[]
}

/** Section « Suivi » de la sidebar. */
export const followUpNav: NavItem[] = [
  {
    to: '/',
    get label() {
      return m.nav.today
    },
    icon: CalendarCheck,
  },
  {
    to: '/pipeline',
    get label() {
      return m.nav.pipeline
    },
    icon: Columns3,
    matches: ['/opportunites'],
  },
  {
    to: '/contacts',
    get label() {
      return m.nav.contacts
    },
    icon: Users,
  },
]

/** Section « Pilotage » (V2). Les modèles de messages sont dans les Réglages. */
export const steeringNav: NavItem[] = [
  {
    to: '/tableau-de-bord',
    get label() {
      return m.nav.dashboard
    },
    get shortLabel() {
      return m.nav.dashboardShort
    },
    icon: BarChart3,
  },
]

export const settingsNav: NavItem = {
  to: '/reglages',
  get label() {
    return m.nav.settings
  },
  icon: SlidersHorizontal,
}

/** Barre d'onglets mobile. */
export const mobileTabs: NavItem[] = [...followUpNav, ...steeringNav, settingsNav]

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  const prefixes = [item.to, ...(item.matches ?? [])]
  return prefixes.some((prefix) =>
    prefix === '/' ? pathname === '/' : pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

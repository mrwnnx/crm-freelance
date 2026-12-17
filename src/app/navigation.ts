import {
  BarChart3,
  CalendarCheck,
  Columns3,
  SlidersHorizontal,
  Users,
  type LucideIcon,
} from 'lucide-react'

import { texts } from '@/i18n'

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
// Libellés en accesseurs : ils suivent la langue active.
export const followUpNav: NavItem[] = [
  {
    to: '/',
    get label() {
      return texts.nav.today
    },
    icon: CalendarCheck,
  },
  {
    to: '/pipeline',
    get label() {
      return texts.nav.pipeline
    },
    icon: Columns3,
    matches: ['/opportunites'],
  },
  {
    to: '/contacts',
    get label() {
      return texts.nav.contacts
    },
    icon: Users,
  },
]

/** Section « Pilotage » (V2). Les modèles de messages sont dans les Réglages. */
export const steeringNav: NavItem[] = [
  {
    to: '/tableau-de-bord',
    get label() {
      return texts.nav.dashboard
    },
    get shortLabel() {
      return texts.nav.dashboardShort
    },
    icon: BarChart3,
  },
]

export const settingsNav: NavItem = {
  to: '/reglages',
  get label() {
    return texts.nav.settings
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

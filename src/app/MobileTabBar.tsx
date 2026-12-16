import { NavLink, useLocation } from 'react-router'

import { fr } from '@/i18n/fr'
import { cn } from '@/lib/utils'

import { isNavItemActive, mobileTabs } from './navigation'

/** Barre d'onglets en bas, < 768 px. */
export function MobileTabBar({ className }: { className?: string }) {
  const { pathname } = useLocation()
  return (
    <nav
      aria-label={fr.nav.mainNavigation}
      className={cn(
        'fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface pb-safe',
        className,
      )}
    >
      <ul className="grid h-16 grid-cols-4">
        {mobileTabs.map((item) => {
          const active = isNavItemActive(item, pathname)
          const Icon = item.icon
          return (
            <li key={item.to} className="flex">
              <NavLink
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-1 flex-col items-center justify-center gap-1 text-caption',
                  active ? 'text-fg' : 'text-fg-secondary',
                )}
              >
                <Icon className="size-[22px]" strokeWidth={1.75} aria-hidden />
                {item.label}
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

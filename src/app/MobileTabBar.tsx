import { NavLink, useLocation } from 'react-router'

import { useOverdueCount } from '@/features/today/hooks'
import { texts } from '@/i18n'
import { cn } from '@/lib/utils'

import { isNavItemActive, mobileTabs } from './navigation'

/** Barre d'onglets en bas, < 768 px. */
export function MobileTabBar({ className }: { className?: string }) {
  const { pathname } = useLocation()
  const overdue = useOverdueCount()
  return (
    <nav
      aria-label={texts.nav.mainNavigation}
      className={cn(
        'fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface pb-safe',
        className,
      )}
    >
      <ul className="grid h-16 grid-cols-5">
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
                <span className="relative flex">
                  <Icon className="size-[22px]" strokeWidth={1.75} aria-hidden />
                  {item.to === '/' && overdue > 0 && (
                    <span
                      aria-hidden
                      className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] leading-none font-semibold text-on-accent"
                    >
                      {overdue}
                    </span>
                  )}
                </span>
                {item.shortLabel ?? item.label}
                {item.to === '/' && overdue > 0 && (
                  <span className="sr-only">{texts.nav.overdueBadge(overdue)}</span>
                )}
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

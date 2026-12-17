import { NavLink, useLocation } from 'react-router'

import { Avatar } from '@/components/Avatar'
import { useAuth } from '@/features/auth/authContext'
import { useOverdueCount } from '@/features/today/hooks'
import { useProfile } from '@/features/settings/hooks'
import { Logo } from '@/components/Logo'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { texts } from '@/i18n'
import { cn } from '@/lib/utils'

import { followUpNav, isNavItemActive, settingsNav, steeringNav, type NavItem } from './navigation'

/**
 * Sidebar : 240 px sur desktop (≥ 1024 px), 56 px icônes seules sur tablette (768–1023 px).
 * Masquée sur mobile (< 768 px), remplacée par la barre d'onglets.
 */
export function Sidebar({ className }: { className?: string }) {
  const overdue = useOverdueCount()
  return (
    <aside
      className={cn('flex h-dvh w-14 shrink-0 flex-col px-2 pt-4 pb-3 lg:w-60 lg:px-3', className)}
    >
      <div className="mb-5 flex h-7 items-center justify-center lg:justify-start lg:px-2">
        <Logo className="lg:hidden" showName={false} />
        <Logo className="hidden lg:flex" />
      </div>

      <nav aria-label={texts.nav.mainNavigation} className="flex flex-1 flex-col">
        {/* Le tableau de bord en premier, puis le suivi au quotidien. */}
        <p className="mb-1 hidden px-2 text-small text-fg-secondary lg:block">
          {texts.nav.sectionSteering}
        </p>
        <ul className="flex flex-col gap-0.5">
          {steeringNav.map((item) => (
            <li key={item.to}>
              <SidebarLink item={item} />
            </li>
          ))}
        </ul>

        <p className="mt-5 mb-1 hidden px-2 text-small text-fg-secondary lg:block">
          {texts.nav.sectionFollowUp}
        </p>
        <ul className="mt-3 flex flex-col gap-0.5 lg:mt-0">
          {followUpNav.map((item) => (
            <li key={item.to}>
              <SidebarLink item={item} badge={item.to === '/' ? overdue : undefined} />
            </li>
          ))}
        </ul>

        <div className="mt-auto flex flex-col gap-0.5">
          <SidebarLink item={settingsNav} />
        </div>
      </nav>

      <SidebarProfile />
    </aside>
  )
}

function SidebarLink({ item, badge }: { item: NavItem; badge?: number }) {
  const { pathname } = useLocation()
  const active = isNavItemActive(item, pathname)
  const Icon = item.icon

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <NavLink
          to={item.to}
          aria-current={active ? 'page' : undefined}
          className={cn(
            'touch-target flex h-9 items-center justify-center gap-2.5 rounded-md px-2 text-body transition-colors lg:h-[34px] lg:justify-start',
            active
              ? 'bg-accent-soft text-body-strong text-fg'
              : 'text-fg-secondary hover:bg-muted hover:text-fg',
          )}
        >
          <span className="relative flex">
            <Icon className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden />
            {badge ? (
              <span
                aria-hidden
                className="absolute -end-1 -top-1 size-2 rounded-full bg-danger lg:hidden"
              />
            ) : null}
          </span>
          <span className="sr-only lg:not-sr-only lg:flex-1 lg:truncate">{item.label}</span>
          {badge ? (
            <span className="hidden min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-caption text-on-accent lg:inline-flex">
              <span aria-hidden>{badge}</span>
              <span className="sr-only">{texts.nav.overdueBadge(badge)}</span>
            </span>
          ) : null}
        </NavLink>
      </TooltipTrigger>
      <TooltipContent side="right" className="lg:hidden">
        {item.label}
      </TooltipContent>
    </Tooltip>
  )
}

/** Prénom + email de l'utilisateur ; ouvre les réglages. */
function SidebarProfile() {
  const { user } = useAuth()
  const { data: profile } = useProfile()
  const email = user?.email ?? ''
  const name = profile?.first_name || email || texts.nav.account
  return (
    <NavLink
      to="/reglages"
      aria-label={`${texts.nav.account} : ${name}`}
      className="mt-2 flex items-center justify-center gap-2.5 rounded-md border-t border-border pt-3 pb-1 lg:justify-start lg:px-2"
    >
      <Avatar name={name} />
      <span className="hidden min-w-0 flex-1 lg:block">
        <span className="block truncate text-body-strong text-fg">{name}</span>
        {email && (
          <span className="block truncate text-small text-fg-secondary">
            <bdi dir="ltr">{email}</bdi>
          </span>
        )}
      </span>
    </NavLink>
  )
}

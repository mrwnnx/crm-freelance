import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

/** Titre de page (Titre 1) + sous-titre (Petit) + actions à droite. */
export function PageHeader({
  title,
  subtitle,
  actions,
  className,
}: {
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  className?: string
}) {
  return (
    <header className={cn('mb-6 flex items-start justify-between gap-4', className)}>
      <div className="min-w-0">
        <h1 className="text-title-1 text-fg">{title}</h1>
        {subtitle && <p className="mt-0.5 text-small text-fg-secondary">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  )
}

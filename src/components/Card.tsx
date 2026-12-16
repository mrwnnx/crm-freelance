import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

/** Carte blanche rayon 14 avec titre (Titre 2) et action à droite. */
export function Card({
  title,
  action,
  children,
  className,
}: {
  title?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn('rounded-lg border border-border bg-surface p-4 md:p-5', className)}>
      {(title || action) && (
        <div className="mb-3 flex min-h-8 items-center justify-between gap-3">
          {title && <h2 className="text-title-2 text-fg">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

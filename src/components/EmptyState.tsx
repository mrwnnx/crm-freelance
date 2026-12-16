import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

/** Pastille 48 px, Titre 2, phrase Petit secondaire centrée, bouton primaire + lien. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  headingLevel = 2,
}: {
  icon: LucideIcon
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
  className?: string
  headingLevel?: 1 | 2
}) {
  const Heading = headingLevel === 1 ? 'h1' : 'h2'
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 px-6 py-16 text-center',
        className,
      )}
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-fg-secondary">
        <Icon className="size-5" strokeWidth={1.75} aria-hidden />
      </span>
      <div className="flex max-w-sm flex-col gap-1">
        <Heading className="text-title-2 text-fg">{title}</Heading>
        {description && <p className="text-small text-fg-secondary">{description}</p>}
      </div>
      {action && <div className="mt-2 flex flex-col items-center gap-2">{action}</div>}
    </div>
  )
}

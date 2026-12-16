import { getInitials } from '@/lib/initials'
import { cn } from '@/lib/utils'

/** Cercle --bg-muted, initiales en Légende text-secondary ; 32 px (M) et 48 px (L). */
export function Avatar({
  name,
  size = 'md',
  className,
}: {
  name: string
  size?: 'md' | 'lg'
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-muted text-caption text-fg-secondary',
        size === 'md' ? 'size-8' : 'size-12 text-small font-medium',
        className,
      )}
    >
      {getInitials(name)}
    </span>
  )
}

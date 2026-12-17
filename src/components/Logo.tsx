import { m } from '@/i18n'
import { cn } from '@/lib/utils'

/** Carré noir « C » + « CRM Freelance ». */
export function Logo({ showName = true, className }: { showName?: boolean; className?: string }) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <span
        aria-hidden
        className="flex size-[22px] shrink-0 items-center justify-center rounded-[6px] bg-accent text-small font-semibold text-on-accent"
      >
        C
      </span>
      {showName && <span className="text-body-strong text-fg">{m.app.name}</span>}
      {!showName && <span className="sr-only">{m.app.name}</span>}
    </span>
  )
}

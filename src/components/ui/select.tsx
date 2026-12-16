import { ChevronDown } from 'lucide-react'
import type * as React from 'react'

import { cn } from '@/lib/utils'

/** Liste déroulante native : accessible et adaptée au mobile, stylée comme un champ. */
export function NativeSelect({ className, children, ...props }: React.ComponentProps<'select'>) {
  return (
    <div className={cn('relative', className)}>
      <select
        data-slot="select"
        className={cn(
          'h-[38px] w-full cursor-pointer appearance-none rounded-md border border-border bg-surface pr-9 pl-3 text-body text-fg outline-none',
          'focus-visible:border-accent focus-visible:shadow-[inset_0_0_0_0.5px_var(--accent)]',
          'disabled:cursor-not-allowed disabled:opacity-40 aria-invalid:border-danger',
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-fg-secondary"
        strokeWidth={1.75}
        aria-hidden
      />
    </div>
  )
}

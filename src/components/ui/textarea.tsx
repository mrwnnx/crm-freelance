import type * as React from 'react'

import { cn } from '@/lib/utils'

export function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'min-h-[76px] w-full resize-y rounded-md border border-border bg-surface px-3 py-2 text-body text-fg outline-none',
        'placeholder:text-fg-secondary',
        'focus-visible:border-accent focus-visible:shadow-[inset_0_0_0_0.5px_var(--accent)]',
        'disabled:cursor-not-allowed disabled:opacity-40 aria-invalid:border-danger',
        className,
      )}
      {...props}
    />
  )
}

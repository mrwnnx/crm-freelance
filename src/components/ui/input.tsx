import type * as React from 'react'

import { cn } from '@/lib/utils'

export function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-[38px] w-full min-w-0 rounded-md border border-border bg-surface px-3 text-body text-fg',
        'placeholder:text-fg-secondary',
        'transition-[border-color,box-shadow] outline-none',
        // Focus : bordure 1.5 px --accent
        'focus-visible:border-accent focus-visible:shadow-[inset_0_0_0_0.5px_var(--accent)]',
        // Erreur : bordure --danger
        'aria-invalid:border-danger aria-invalid:focus-visible:shadow-[inset_0_0_0_0.5px_var(--danger)]',
        'disabled:cursor-not-allowed disabled:opacity-40',
        'file:border-0 file:bg-transparent file:text-body-strong',
        className,
      )}
      {...props}
    />
  )
}

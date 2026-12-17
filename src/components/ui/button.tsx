import { cva, type VariantProps } from 'class-variance-authority'
import { Loader2 } from 'lucide-react'
import { Slot } from 'radix-ui'
import type * as React from 'react'

import { texts } from '@/i18n'
import { cn } from '@/lib/utils'

export const buttonVariants = cva(
  [
    'touch-target inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md text-body-strong whitespace-nowrap select-none',
    'transition-[background-color,border-color,color,transform] duration-100',
    'active:scale-[0.98]',
    'disabled:pointer-events-none disabled:opacity-40 aria-disabled:pointer-events-none aria-disabled:opacity-40',
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ],
  {
    variants: {
      variant: {
        primary: 'bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-pressed',
        secondary:
          'border border-border bg-surface text-fg hover:bg-muted active:border-border-strong active:bg-accent-soft',
        ghost: 'text-fg hover:bg-muted active:bg-accent-soft',
        danger:
          'bg-danger text-on-accent hover:bg-danger/90 active:bg-danger/80 dark:text-on-accent',
        space: 'bg-space text-on-space hover:bg-space-hover active:bg-space-hover',
      },
      size: {
        md: 'h-[34px] px-3.5',
        sm: 'h-7 px-2.5 text-small font-medium',
        icon: 'size-8 border border-border bg-surface hover:bg-muted',
      },
    },
    compoundVariants: [
      { size: 'icon', variant: 'ghost', class: 'border-transparent bg-transparent' },
    ],
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)

type ButtonProps = React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    /** Shows a spinner, disables the button and replaces the label. */
    loading?: boolean
    loadingText?: string
  }

export function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  loadingText = texts.common.saving,
  disabled,
  children,
  type,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : 'button'

  if (size === 'icon' && import.meta.env.DEV && !props['aria-label'] && !asChild) {
    console.warn('Button icon: `aria-label` est obligatoire.')
  }

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={asChild ? undefined : disabled || loading}
      aria-busy={loading || undefined}
      type={asChild ? undefined : (type ?? 'button')}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 className="animate-spin" strokeWidth={1.75} aria-hidden />
          {size === 'icon' ? null : loadingText}
        </>
      ) : (
        children
      )}
    </Comp>
  )
}

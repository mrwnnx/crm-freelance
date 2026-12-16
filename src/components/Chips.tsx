import type { LucideIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

export type ChipOption<T extends string> = {
  value: T
  label: string
  count?: number
  icon?: LucideIcon
}

/**
 * Puces de choix (rayon full, bordure) ; sélectionnée = fond accent-soft + bordure accent.
 * `variant="solid"` : sélectionnée en noir (filtres de liste, comme sur mobile).
 */
export function Chips<T extends string>({
  options,
  value,
  onChange,
  label,
  variant = 'soft',
  className,
  onClear,
}: {
  options: ChipOption<T>[]
  value: T | null
  onChange: (value: T) => void
  /** Si fourni, cliquer sur la puce choisie la désélectionne (choix facultatif). */
  onClear?: () => void
  label: string
  variant?: 'soft' | 'solid'
  className?: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('flex flex-wrap gap-2', className)}>
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => (selected && onClear ? onClear() : onChange(option.value))}
            className={cn(
              'touch-target inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-body-strong whitespace-nowrap transition-colors',
              selected
                ? variant === 'solid'
                  ? 'border-accent bg-accent text-on-accent'
                  : 'border-accent bg-accent-soft text-fg'
                : 'border-border bg-surface text-fg hover:bg-muted',
            )}
          >
            {option.icon && <option.icon className="size-3.5" strokeWidth={1.75} aria-hidden />}
            {option.label}
            {option.count !== undefined && (
              <span
                className={cn(selected && variant === 'solid' ? 'opacity-70' : 'text-fg-secondary')}
              >
                {option.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

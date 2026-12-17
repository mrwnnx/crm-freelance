import { Check } from 'lucide-react'

import { LOCALE_NAMES, LOCALES, type Locale } from '@/i18n'
import { cn } from '@/lib/utils'

type Props = {
  value: Locale
  onChange: (locale: Locale) => void
  labelledBy: string
  disabled?: boolean
  /** « list » : grandes lignes (écran de choix) ; « chips » : puces (Réglages). */
  variant?: 'list' | 'chips'
}

/** Choix de la langue. Chaque nom est écrit dans sa propre langue. */
export function LanguageOptions({
  value,
  onChange,
  labelledBy,
  disabled,
  variant = 'chips',
}: Props) {
  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      className={cn(variant === 'list' ? 'flex flex-col gap-2' : 'flex flex-wrap gap-2')}
    >
      {LOCALES.map((locale) => {
        const selected = value === locale
        return (
          <button
            key={locale}
            type="button"
            role="radio"
            lang={locale}
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(locale)}
            className={cn(
              'touch-target cursor-pointer border text-body-strong transition-colors disabled:cursor-not-allowed disabled:opacity-60',
              variant === 'list'
                ? 'flex h-12 w-full items-center justify-between rounded-md px-4'
                : 'inline-flex h-8 items-center gap-1.5 rounded-full px-3',
              selected
                ? 'border-accent bg-accent-soft text-fg'
                : 'border-border bg-surface text-fg-secondary hover:bg-muted hover:text-fg',
            )}
          >
            {LOCALE_NAMES[locale]}
            {variant === 'list' && selected ? (
              <Check className="size-4" strokeWidth={2} aria-hidden />
            ) : null}
          </button>
        )
      })}
    </div>
  )
}

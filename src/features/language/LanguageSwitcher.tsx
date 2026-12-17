import { LOCALE_NAMES, LOCALES, m, setLocale, useLocale } from '@/i18n'
import { cn } from '@/lib/utils'

/** Petit choix de langue des écrans de connexion (gardé dans le navigateur). */
export function LanguageSwitcher({ className }: { className?: string }) {
  const locale = useLocale()
  return (
    <nav aria-label={m.language.label} className={cn('flex justify-center gap-1', className)}>
      {LOCALES.map((value) => (
        <button
          key={value}
          type="button"
          lang={value}
          aria-pressed={locale === value}
          onClick={() => setLocale(value)}
          className={cn(
            'touch-target cursor-pointer rounded-sm px-2 py-1 text-small transition-colors',
            locale === value
              ? 'text-fg underline underline-offset-2'
              : 'text-fg-secondary hover:text-fg',
          )}
        >
          {LOCALE_NAMES[value]}
        </button>
      ))}
    </nav>
  )
}

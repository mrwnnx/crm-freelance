import { Languages } from 'lucide-react'

import { useLanguage } from '@/app/language'
import { isLanguage, LANGUAGE_NAMES, LANGUAGES, texts } from '@/i18n'
import { cn } from '@/lib/utils'

/** Petit choix de langue des écrans sans compte (connexion, pages légales). */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { language, setLanguage } = useLanguage()
  return (
    <label
      className={cn(
        'relative inline-flex items-center gap-1.5 rounded-md text-small text-fg-secondary focus-within:text-fg hover:text-fg',
        className,
      )}
    >
      <Languages className="size-4" strokeWidth={1.75} aria-hidden />
      <span className="sr-only">{texts.language.label}</span>
      <select
        value={language}
        onChange={(event) => {
          if (isLanguage(event.target.value)) setLanguage(event.target.value)
        }}
        className="touch-target cursor-pointer appearance-none bg-transparent py-1.5 font-medium outline-none"
      >
        {LANGUAGES.map((l) => (
          <option key={l} value={l} lang={l}>
            {LANGUAGE_NAMES[l]}
          </option>
        ))}
      </select>
    </label>
  )
}

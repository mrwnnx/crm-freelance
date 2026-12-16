import { Monitor, Moon, Sun } from 'lucide-react'

import { useTheme, type ThemePreference } from '@/app/theme'
import { PageHeader } from '@/components/PageHeader'
import { fr } from '@/i18n/fr'
import { cn } from '@/lib/utils'

const themeOptions: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: fr.theme.light, icon: Sun },
  { value: 'dark', label: fr.theme.dark, icon: Moon },
  { value: 'system', label: fr.theme.system, icon: Monitor },
]

export function SettingsPage() {
  const { theme, setTheme } = useTheme()
  return (
    <>
      <PageHeader title={fr.pages.settings.title} subtitle={fr.pages.settings.subtitle} />

      <section className="max-w-xl rounded-lg border border-border bg-surface p-5">
        <h2 id="theme-label" className="mb-3 text-title-2 text-fg">
          {fr.theme.label}
        </h2>
        {/* Puces de choix : sélectionnée = fond accent-soft + bordure accent */}
        <div role="radiogroup" aria-labelledby="theme-label" className="flex flex-wrap gap-2">
          {themeOptions.map(({ value, label, icon: Icon }) => {
            const selected = theme === value
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setTheme(value)}
                className={cn(
                  'touch-target inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-body-strong transition-colors',
                  selected
                    ? 'border-accent bg-accent-soft text-fg'
                    : 'border-border bg-surface text-fg-secondary hover:bg-muted hover:text-fg',
                )}
              >
                <Icon className="size-4" strokeWidth={1.75} aria-hidden />
                {label}
              </button>
            )
          })}
        </div>
      </section>
    </>
  )
}

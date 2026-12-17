import { Check } from 'lucide-react'
import { toast } from 'sonner'

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useProfile, useSaveLanguage } from '@/features/settings/hooks'
import { getLanguage, LANGUAGE_NAMES, LANGUAGES, texts } from '@/i18n'
import { errorMessage } from '@/lib/errors'
import { cn } from '@/lib/utils'

/**
 * Première connexion : le CRM demande la langue (profil sans langue).
 * La fenêtre ne se ferme qu'avec un choix ; la question n'est plus posée ensuite.
 */
export function LanguagePrompt() {
  const profile = useProfile()
  const save = useSaveLanguage()
  const open = profile.isSuccess && profile.data !== null && !profile.data.language
  const current = getLanguage()

  return (
    <Dialog open={open}>
      <DialogContent
        showClose={false}
        className="max-w-[400px]"
        // Focus sur la langue proposée (celle du navigateur), pas sur la première.
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          const content = event.currentTarget as HTMLElement
          content.querySelector<HTMLElement>('[data-current]')?.focus()
        }}
        onEscapeKeyDown={(event) => event.preventDefault()}
        onPointerDownOutside={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
      >
        <DialogHeader className="pe-5">
          <DialogTitle>{texts.language.promptTitle}</DialogTitle>
          <DialogDescription>{texts.language.promptSubtitle}</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div role="group" aria-label={texts.language.label} className="flex flex-col gap-2">
            {LANGUAGES.map((language) => {
              const pending = save.isPending && save.variables.language === language
              return (
                <button
                  key={language}
                  type="button"
                  lang={language}
                  data-current={language === current || undefined}
                  disabled={save.isPending}
                  onClick={() =>
                    save.mutate(
                      { language, first: true },
                      { onError: (error) => toast.error(errorMessage(error)) },
                    )
                  }
                  className={cn(
                    'touch-target flex h-12 cursor-pointer items-center justify-between rounded-md border px-4 text-body-strong transition-colors disabled:cursor-default disabled:opacity-60',
                    language === current
                      ? 'border-accent bg-accent-soft text-fg'
                      : 'border-border bg-surface text-fg hover:bg-muted',
                  )}
                >
                  {LANGUAGE_NAMES[language]}
                  {pending ? (
                    <span className="text-small text-fg-secondary">
                      {texts.language.promptSaving}
                    </span>
                  ) : (
                    language === current && <Check className="size-4" strokeWidth={2} aria-hidden />
                  )}
                </button>
              )
            })}
          </div>
        </DialogBody>
      </DialogContent>
    </Dialog>
  )
}

import { useEffect, useState } from 'react'
import { Outlet } from 'react-router'
import { toast } from 'sonner'

import { Logo } from '@/components/Logo'
import { FullPageLoader } from '@/components/Spinner'
import { Button } from '@/components/ui/button'
import { useProfile } from '@/features/settings/hooks'
import { getLocale, isLocale, messagesFor, setLocale, type Locale } from '@/i18n'
import { errorMessage } from '@/lib/errors'

import { useChooseLanguage } from './hooks'
import { LanguageOptions } from './LanguageOptions'

/**
 * Avant l'appli : si la langue n'a jamais été choisie, on la demande (une seule fois).
 * Sinon, on applique celle du profil (choisie sur un autre appareil par exemple).
 */
export function LanguageGate() {
  const profile = useProfile()
  const saved = profile.data?.language
  const savedLocale = isLocale(saved) ? saved : null

  useEffect(() => {
    if (savedLocale && savedLocale !== getLocale()) setLocale(savedLocale)
  }, [savedLocale])

  if (profile.isPending) return <FullPageLoader />
  // Profil illisible : on n'empêche pas d'utiliser l'appli (les écrans affichent l'erreur).
  if (profile.isError || !profile.data || profile.data.language) return <Outlet />
  return <LanguageChoiceScreen />
}

export function LanguageChoiceScreen() {
  const [selected, setSelected] = useState<Locale>(getLocale)
  const choose = useChooseLanguage()
  // L'écran s'affiche dans la langue sélectionnée, avant même de valider.
  const t = messagesFor(selected).language

  const onContinue = () =>
    choose.mutate(
      { locale: selected, firstChoice: true },
      { onError: (err) => toast.error(errorMessage(err)) },
    )

  return (
    <div
      lang={selected}
      className="flex min-h-dvh flex-col items-center justify-center bg-page px-4 py-10"
    >
      <main className="w-full max-w-[340px] rounded-lg border border-border bg-surface p-7 max-sm:p-5">
        <Logo className="mb-6" />
        <h1 id="language-choice-title" className="text-title-2 text-fg">
          {t.chooseTitle}
        </h1>
        <p className="mt-1 mb-5 text-body text-fg-secondary">{t.chooseHint}</p>
        <LanguageOptions
          variant="list"
          value={selected}
          onChange={setSelected}
          labelledBy="language-choice-title"
          disabled={choose.isPending}
        />
        <Button className="mt-6 w-full" onClick={onContinue} disabled={choose.isPending}>
          {t.continue}
        </Button>
      </main>
    </div>
  )
}

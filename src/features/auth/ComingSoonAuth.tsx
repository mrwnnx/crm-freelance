import { fr } from '@/i18n/fr'

type AuthPageKey = 'login' | 'signup' | 'checkEmail' | 'forgotPassword' | 'resetPassword'

/** Écran d'authentification provisoire : titre + sous-titre (formulaires en phase 2). */
export function ComingSoonAuth({ page }: { page: AuthPageKey }) {
  const { title, subtitle } = fr.pages[page]
  return (
    <>
      <h1 className="text-title-1 text-fg">{title}</h1>
      <p className="mt-1 text-small text-fg-secondary">{subtitle}</p>
      <p className="mt-5 rounded-md bg-muted px-3 py-2.5 text-small text-fg-secondary">
        {fr.common.comingSoon}
      </p>
    </>
  )
}

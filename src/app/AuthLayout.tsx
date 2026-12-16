import { Outlet } from 'react-router'

import { Logo } from '@/components/Logo'
import { fr } from '@/i18n/fr'

/** Carte centrée sur fond gris, « Offert par Space Academy · open source » dessous. */
export function AuthLayout() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-page px-4 py-10">
      <main className="w-full max-w-[340px] rounded-lg border border-border bg-surface p-7 max-sm:p-5">
        <Logo className="mb-6" />
        <Outlet />
      </main>
      <p className="mt-4 text-small text-fg-secondary">{fr.app.offeredBy}</p>
    </div>
  )
}

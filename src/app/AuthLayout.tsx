import { Outlet } from 'react-router'

import { LegalFooter } from '@/components/LegalFooter'
import { Logo } from '@/components/Logo'
import { LanguageSwitcher } from '@/features/language/LanguageSwitcher'

/** Carte centrée sur fond gris, Space Academy et liens légaux dessous. */
export function AuthLayout() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-page px-4 py-10">
      <main className="w-full max-w-[340px] rounded-lg border border-border bg-surface p-7 max-sm:p-5">
        <div className="mb-6 flex items-center justify-between gap-3">
          <Logo />
          <LanguageSwitcher />
        </div>
        <Outlet />
      </main>
      <LegalFooter className="mt-4" />
    </div>
  )
}

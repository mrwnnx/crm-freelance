import { Outlet } from 'react-router'

import { useAppReminders } from '@/features/app/useAppReminders'
import { LanguagePrompt } from '@/features/language/LanguagePrompt'
import { texts } from '@/i18n'

import { AddFab } from './AddFab'
import { MobileTabBar } from './MobileTabBar'
import { Sidebar } from './Sidebar'

/**
 * Desktop ≥ 1024 px : sidebar 240 px + panneau blanc (marge 8, rayon 14, padding 32).
 * Tablette 768–1023 px : sidebar 56 px (icônes).
 * Mobile < 768 px : contenu sur le fond gris, barre d'onglets en bas + bouton « + ».
 */
export function AppLayout() {
  useAppReminders()
  return (
    <div className="min-h-dvh bg-page md:flex md:h-dvh md:overflow-hidden">
      <a
        href="#contenu"
        className="sr-only z-50 rounded-md bg-accent px-3 py-2 text-on-accent focus:not-sr-only focus:fixed focus:start-2 focus:top-2"
      >
        {texts.common.skipToContent}
      </a>

      <Sidebar className="sticky top-0 hidden md:flex" />

      <main id="contenu" tabIndex={-1} className="min-w-0 flex-1 outline-none md:py-2 md:pe-2">
        <div className="px-4 pt-5 pb-[calc(64px+88px+env(safe-area-inset-bottom))] md:h-full md:overflow-y-auto md:rounded-lg md:border md:border-border md:bg-surface md:p-8">
          <Outlet />
        </div>
      </main>

      <MobileTabBar className="md:hidden" />
      <AddFab className="md:hidden" />
      <LanguagePrompt />
    </div>
  )
}

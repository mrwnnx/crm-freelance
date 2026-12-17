import { Fragment, type ReactNode } from 'react'

import { useLocale } from '@/i18n'

/** Quand la langue change, l'appli est redessinée pour que tous les textes suivent. */
export function LocaleBoundary({ children }: { children: ReactNode }) {
  const locale = useLocale()
  return <Fragment key={locale}>{children}</Fragment>
}

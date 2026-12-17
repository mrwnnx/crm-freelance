import { Link } from 'react-router'

import { texts } from '@/i18n'
import { cn } from '@/lib/utils'

/** « Créé et offert par Space Academy » + liens vers les pages légales. */
export function LegalFooter({ className }: { className?: string }) {
  const links = [
    { to: '/conditions-utilisation', label: texts.legal.terms.title },
    { to: '/confidentialite', label: texts.legal.privacy.title },
    { to: '/mentions-legales', label: texts.legal.notice.title },
  ]
  return (
    <footer className={cn('text-center text-small text-fg-secondary', className)}>
      <p>{texts.app.offeredBy}</p>
      <nav
        aria-label={texts.legal.navigation}
        className="mt-1 flex flex-wrap items-center justify-center gap-x-4"
      >
        {links.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className="touch-target rounded-sm py-1.5 underline underline-offset-2 hover:text-fg"
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </footer>
  )
}

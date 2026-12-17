import { Link } from 'react-router'

import { fr } from '@/i18n/fr'
import { cn } from '@/lib/utils'

const links = [
  { to: '/conditions-utilisation', label: fr.legal.terms.title },
  { to: '/confidentialite', label: fr.legal.privacy.title },
  { to: '/mentions-legales', label: fr.legal.notice.title },
]

/** « Créé et offert par Space Academy » + liens vers les pages légales. */
export function LegalFooter({ className }: { className?: string }) {
  return (
    <footer className={cn('text-center text-small text-fg-secondary', className)}>
      <p>{fr.app.offeredBy}</p>
      <nav
        aria-label={fr.legal.navigation}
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

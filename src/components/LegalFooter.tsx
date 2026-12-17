import { Link } from 'react-router'

import { m } from '@/i18n'
import { cn } from '@/lib/utils'

const links = [
  { to: '/conditions-utilisation', doc: 'terms' },
  { to: '/confidentialite', doc: 'privacy' },
  { to: '/mentions-legales', doc: 'notice' },
] as const

/** « Créé et offert par Space Academy » + liens vers les pages légales. */
export function LegalFooter({ className }: { className?: string }) {
  return (
    <footer className={cn('text-center text-small text-fg-secondary', className)}>
      <p>{m.app.offeredBy}</p>
      <nav
        aria-label={m.legal.navigation}
        className="mt-1 flex flex-wrap items-center justify-center gap-x-4"
      >
        {links.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className="touch-target rounded-sm py-1.5 underline underline-offset-2 hover:text-fg"
          >
            {m.legal[link.doc].title}
          </Link>
        ))}
      </nav>
    </footer>
  )
}

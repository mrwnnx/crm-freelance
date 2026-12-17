import { ArrowLeft } from 'lucide-react'
import { Link, ScrollRestoration } from 'react-router'

import { LegalFooter } from '@/components/LegalFooter'
import { Logo } from '@/components/Logo'
import { LanguageSwitcher } from '@/features/language/LanguageSwitcher'
import { texts } from '@/i18n'
import type { LegalDocument } from '@/i18n/legal'

/** Page légale, lisible avec ou sans compte. */
export function LegalPage({ document }: { document: LegalDocument }) {
  const t = texts.legal
  return (
    <div className="flex min-h-dvh flex-col items-center bg-page px-4 py-10 max-sm:py-5">
      {/* Passer d'une page légale à l'autre remonte en haut. */}
      <ScrollRestoration />
      <main className="w-full max-w-2xl rounded-lg border border-border bg-surface p-8 max-sm:p-5">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Logo />
          <div className="flex items-center gap-4">
            <LanguageSwitcher />
            <Link
              to="/"
              className="touch-target inline-flex items-center gap-1.5 rounded-sm text-small font-medium text-fg-secondary hover:text-fg"
            >
              <ArrowLeft className="size-4 rtl:-scale-x-100" aria-hidden />
              {t.back}
            </Link>
          </div>
        </div>
        <h1 className="text-title-1 text-fg">{document.title}</h1>
        <p className="mt-1 text-small text-fg-secondary">{t.updatedAt}</p>
        {t.translationNotice && (
          <p className="mt-3 rounded-md bg-info-soft px-3 py-2 text-small text-fg">
            {t.translationNotice}
          </p>
        )}
        <p className="mt-4 text-body text-fg">{document.intro}</p>
        {document.sections.map((section) => (
          <section key={section.title} className="mt-6 flex flex-col gap-2 text-body text-fg">
            <h2 className="text-title-2">{section.title}</h2>
            {section.content.map((block) =>
              typeof block === 'string' ? (
                <p key={block}>{block}</p>
              ) : (
                <ul key={block[0]} className="flex list-disc flex-col gap-1 ps-5">
                  {block.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ),
            )}
          </section>
        ))}
        <p className="mt-8 border-t border-border pt-4 text-small text-fg-secondary">
          {t.question}{' '}
          <a
            href={`mailto:${t.contactEmail}`}
            className="rounded-sm font-medium text-fg underline underline-offset-2"
          >
            {t.contactEmail}
          </a>
        </p>
      </main>
      <LegalFooter className="mt-4" />
    </div>
  )
}

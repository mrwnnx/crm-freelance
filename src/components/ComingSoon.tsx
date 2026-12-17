import { Hammer } from 'lucide-react'

import { m } from '@/i18n'

import { EmptyState } from './EmptyState'

/** Contenu provisoire des pages pas encore construites. */
export function ComingSoon() {
  return (
    <EmptyState icon={Hammer} title={m.common.comingSoon} description={m.common.comingSoonHint} />
  )
}

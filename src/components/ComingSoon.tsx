import { Hammer } from 'lucide-react'

import { fr } from '@/i18n/fr'

import { EmptyState } from './EmptyState'

/** Contenu provisoire des pages pas encore construites. */
export function ComingSoon() {
  return (
    <EmptyState icon={Hammer} title={fr.common.comingSoon} description={fr.common.comingSoonHint} />
  )
}

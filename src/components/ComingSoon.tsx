import { Hammer } from 'lucide-react'

import { texts } from '@/i18n'

import { EmptyState } from './EmptyState'

/** Contenu provisoire des pages pas encore construites. */
export function ComingSoon() {
  return (
    <EmptyState
      icon={Hammer}
      title={texts.common.comingSoon}
      description={texts.common.comingSoonHint}
    />
  )
}

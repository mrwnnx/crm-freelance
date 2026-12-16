import type { StageKind } from '@/types/database'

export type ContactStatus = 'client' | 'prospect'

/** Client si au moins une opportunité est dans une étape « won ». Jamais stocké. */
export function contactStatus(opportunityStageKinds: Iterable<StageKind>): ContactStatus {
  for (const kind of opportunityStageKinds) if (kind === 'won') return 'client'
  return 'prospect'
}

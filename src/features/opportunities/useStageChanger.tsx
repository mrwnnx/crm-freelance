import { useState } from 'react'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/ConfirmDialog'
import type { OpportunityWithContact } from '@/data/opportunities'
import { texts } from '@/i18n'
import { errorMessage } from '@/lib/errors'
import type { Stage } from '@/types/database'

import { useMoveOpportunity } from './hooks'
import { LostDialog, type LostChoice } from './LostDialog'

const t = texts.opportunities.stage

type Pending = { opportunity: OpportunityWithContact; from: Stage; to: Stage }

/**
 * Changement d'étape partagé (fiche, menu des cartes, glisser-déposer) :
 * « Gagné » et « Perdu » passent par une confirmation, les autres étapes
 * sont appliquées tout de suite (mise à jour optimiste).
 */
export function useStageChanger(stages: Stage[] | undefined) {
  const move = useMoveOpportunity()
  const [pending, setPending] = useState<Pending | null>(null)

  const run = ({ opportunity, from, to }: Pending, onDone?: () => void, lost?: LostChoice) => {
    move.mutate(
      { opportunity, from, to, lost },
      {
        onSuccess: () => {
          toast(to.kind === 'won' ? t.wonDone : to.kind === 'lost' ? t.lostDone : t.moved(to.name))
          onDone?.()
        },
        onError: (err) => toast.error(`${t.moveError} ${errorMessage(err)}`),
      },
    )
  }

  const requestMove = (
    opportunity: OpportunityWithContact,
    toStageId: string,
    options: { confirm?: boolean } = {},
  ) => {
    const from = stages?.find((s) => s.id === opportunity.stage_id)
    const to = stages?.find((s) => s.id === toStageId)
    if (!from || !to || from.id === to.id) return
    if (to.kind !== 'open' && options.confirm !== false) setPending({ opportunity, from, to })
    else run({ opportunity, from, to })
  }

  const won = pending?.to.kind === 'won'
  const dialog =
    pending?.to.kind === 'lost' ? (
      <LostDialog
        key={pending.opportunity.id}
        open
        onOpenChange={(open) => !open && setPending(null)}
        pending={move.isPending}
        onConfirm={(choice) => run(pending, () => setPending(null), choice)}
      />
    ) : (
      <ConfirmDialog
        open={pending !== null && won}
        onOpenChange={(open) => !open && setPending(null)}
        title={won ? t.wonTitle : t.lostTitle}
        description={
          won ? t.wonDescription(pending.opportunity.contact?.name ?? '') : t.lostDescription
        }
        confirmLabel={won ? t.wonConfirm : t.lostConfirm}
        variant={won ? 'primary' : 'danger'}
        loadingText={texts.common.saving}
        pending={move.isPending}
        onConfirm={() => pending && run(pending, () => setPending(null))}
      />
    )

  return { requestMove, dialog, isMoving: move.isPending }
}

import { useId, useState } from 'react'

import { Chips } from '@/components/Chips'
import { FormDialog } from '@/components/FormDialog'
import { Button } from '@/components/ui/button'
import { addMonths, todayString } from '@/domain/followUp'
import { texts } from '@/i18n'
import { formatFullDate } from '@/lib/format'
import type { LostReason } from '@/types/database'

const LOST_REASONS = Object.keys(texts.lostReasons) as LostReason[]

export type LostChoice = {
  reason: LostReason | null
  remindDate: string | null
  remindNote: string | null
}

/** Confirmation « Perdu » : raison (facultative) et rappel à 6 mois (coché par défaut). */
export function LostDialog({
  open,
  onOpenChange,
  onConfirm,
  pending,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (choice: LostChoice) => void
  pending?: boolean
}) {
  const t = texts.opportunities.stage
  const checkboxId = useId()
  const [reason, setReason] = useState<LostReason | null>(null)
  const [remind, setRemind] = useState(true)
  const remindDate = addMonths(todayString(), 6)

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t.lostTitle}
      description={t.lostDescription}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            {texts.common.cancel}
          </Button>
          <Button
            variant="danger"
            loading={pending}
            loadingText={texts.common.saving}
            onClick={() =>
              onConfirm({
                reason,
                remindDate: remind ? remindDate : null,
                remindNote: remind ? texts.lost.remindNote : null,
              })
            }
          >
            {t.lostConfirm}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <p className="text-small text-fg">{texts.lost.reasonLabel}</p>
          <Chips
            label={texts.lost.reasonLabel}
            value={reason}
            onChange={setReason}
            onClear={() => setReason(null)}
            options={LOST_REASONS.map((r) => ({ value: r, label: texts.lostReasons[r] }))}
          />
        </div>
        <div className="flex items-start gap-3">
          <input
            id={checkboxId}
            type="checkbox"
            checked={remind}
            onChange={(e) => setRemind(e.target.checked)}
            className="mt-0.5 size-5 shrink-0 cursor-pointer accent-[var(--accent)]"
          />
          <label htmlFor={checkboxId} className="cursor-pointer">
            <span className="text-body-strong text-fg">{texts.lost.remind}</span>
            <span className="block text-small text-fg-secondary">
              {texts.lost.remindHelp(formatFullDate(remindDate))}
            </span>
          </label>
        </div>
      </div>
    </FormDialog>
  )
}

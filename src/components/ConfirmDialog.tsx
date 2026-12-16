import type { ReactNode } from 'react'

import { FormDialog } from '@/components/FormDialog'
import { Button } from '@/components/ui/button'
import { fr } from '@/i18n/fr'

/** Confirmation d'une action destructrice (bouton Danger). */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
  pending,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description: ReactNode
  confirmLabel: string
  onConfirm: () => void
  pending?: boolean
}) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            {fr.common.cancel}
          </Button>
          <Button
            variant="danger"
            onClick={onConfirm}
            loading={pending}
            loadingText={fr.common.deleting}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-body text-fg-secondary">{description}</p>
    </FormDialog>
  )
}

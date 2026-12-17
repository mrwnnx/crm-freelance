import type { ReactNode } from 'react'

import { FormDialog } from '@/components/FormDialog'
import { Button } from '@/components/ui/button'
import { texts } from '@/i18n'

/** Confirmation d'une action (bouton Danger par défaut). */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
  pending,
  variant = 'danger',
  loadingText = texts.common.deleting,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description: ReactNode
  confirmLabel: string
  onConfirm: () => void
  pending?: boolean
  variant?: 'danger' | 'primary'
  loadingText?: string
}) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            {texts.common.cancel}
          </Button>
          <Button variant={variant} onClick={onConfirm} loading={pending} loadingText={loadingText}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-body text-fg-secondary">{description}</p>
    </FormDialog>
  )
}

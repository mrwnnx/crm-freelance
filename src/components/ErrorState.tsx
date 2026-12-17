import { WifiOff } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { m } from '@/i18n'
import { errorMessage } from '@/lib/errors'

import { EmptyState } from './EmptyState'

/** Erreur de chargement : message + « Réessayer ». */
export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <EmptyState
      icon={WifiOff}
      title={errorMessage(error)}
      action={
        onRetry && (
          <Button variant="secondary" onClick={onRetry}>
            {m.common.retry}
          </Button>
        )
      }
    />
  )
}

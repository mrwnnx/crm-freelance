import { WifiOff } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { texts } from '@/i18n'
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
            {texts.common.retry}
          </Button>
        )
      }
    />
  )
}

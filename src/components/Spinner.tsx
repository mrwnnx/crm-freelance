import { Loader2 } from 'lucide-react'

import { fr } from '@/i18n/fr'
import { cn } from '@/lib/utils'

export function Spinner({ className }: { className?: string }) {
  return (
    <Loader2
      className={cn('size-5 animate-spin text-fg-secondary', className)}
      strokeWidth={1.75}
      aria-hidden
    />
  )
}

export function FullPageLoader() {
  return (
    <div role="status" className="flex min-h-dvh items-center justify-center bg-page">
      <Spinner />
      <span className="sr-only">{fr.common.loading}</span>
    </div>
  )
}

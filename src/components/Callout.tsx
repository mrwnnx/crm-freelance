import { AlertTriangle, CircleAlert, CircleCheck, Info } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

const tones = {
  warning: { box: 'bg-warning-soft', icon: AlertTriangle, iconClass: 'text-warning' },
  danger: { box: 'bg-danger-soft', icon: CircleAlert, iconClass: 'text-danger' },
  info: { box: 'bg-info-soft', icon: Info, iconClass: 'text-info' },
  success: { box: 'bg-success-soft', icon: CircleCheck, iconClass: 'text-success' },
} as const

/** Encadré d'information (doublon, erreur, confirmation) avec action optionnelle à droite. */
export function Callout({
  tone = 'info',
  children,
  action,
  className,
}: {
  tone?: keyof typeof tones
  children: ReactNode
  action?: ReactNode
  className?: string
}) {
  const { box, icon: Icon, iconClass } = tones[tone]
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-2.5 rounded-md px-3 py-2.5 text-small text-fg',
        box,
        className,
      )}
    >
      <Icon className={cn('mt-px size-4 shrink-0', iconClass)} strokeWidth={1.75} aria-hidden />
      <div className="min-w-0 flex-1 leading-5">{children}</div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

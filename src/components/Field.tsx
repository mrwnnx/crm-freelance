import { useId, type ReactNode } from 'react'

import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

export type FieldControlProps = {
  id: string
  'aria-invalid'?: true
  'aria-describedby'?: string
}

/** Libellé Légende au-dessus, aide en text-secondary ou erreur rouge en dessous. */
export function Field({
  label,
  error,
  help,
  className,
  children,
}: {
  label: ReactNode
  error?: string
  help?: ReactNode
  className?: string
  children: (props: FieldControlProps) => ReactNode
}) {
  const id = useId()
  const messageId = `${id}-message`
  const hasMessage = Boolean(error || help)
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={id}>{label}</Label>
      {children({
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': hasMessage ? messageId : undefined,
      })}
      {error ? (
        <p id={messageId} className="text-small text-danger">
          {error}
        </p>
      ) : help ? (
        <p id={messageId} className="text-small text-fg-secondary">
          {help}
        </p>
      ) : null}
    </div>
  )
}

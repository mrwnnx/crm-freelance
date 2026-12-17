import type { ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'

import { Callout } from '@/components/Callout'
import { texts } from '@/i18n'
import { isSupabaseConfigured } from '@/lib/supabase'
import { cn } from '@/lib/utils'

export function AuthHeader({ title, subtitle }: { title: ReactNode; subtitle?: ReactNode }) {
  return (
    <div className="mb-5">
      {!isSupabaseConfigured && (
        <Callout tone="danger" className="mb-4">
          {texts.auth.notConfigured}
        </Callout>
      )}
      <h1 className="text-title-1 text-fg">{title}</h1>
      {subtitle && <p className="mt-1 text-small text-fg-secondary">{subtitle}</p>}
    </div>
  )
}

/** Lien souligné (« Mot de passe oublié ? », « Se connecter »). */
export function TextLink({ className, ...props }: LinkProps) {
  return (
    <Link
      className={cn(
        'rounded-sm text-small font-medium text-fg underline underline-offset-2 hover:text-fg-secondary',
        className,
      )}
      {...props}
    />
  )
}

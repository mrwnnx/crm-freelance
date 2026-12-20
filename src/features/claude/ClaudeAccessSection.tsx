import { Copy, Unplug } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ErrorState } from '@/components/ErrorState'
import { Field } from '@/components/Field'
import { Spinner } from '@/components/Spinner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { ClaudeGrant } from '@/data/oauth'
import { texts } from '@/i18n'
import { errorMessage } from '@/lib/errors'
import { formatLongDate, localDay } from '@/lib/format'

import { useClaudeGrants, useRevokeClaudeGrant } from './hooks'

/** Réglages → « Connexion à Claude » : liste des accès donnés, et « Révoquer ». */
export function ClaudeAccessSection() {
  const t = texts.claudeAccess.settings
  const grants = useClaudeGrants()
  const revoke = useRevokeClaudeGrant()
  const [target, setTarget] = useState<ClaudeGrant | null>(null)

  const onConfirm = () => {
    if (!target) return
    revoke.mutate(target.clientId, {
      onSuccess: () => {
        setTarget(null)
        toast(t.revoked)
      },
      onError: (err) => toast.error(errorMessage(err)),
    })
  }

  return (
    <section
      aria-labelledby="settings-claude"
      className="rounded-lg border border-border bg-surface p-5 max-md:p-4"
    >
      <h2 id="settings-claude" className="mb-1 text-title-2 text-fg">
        {t.title}
      </h2>
      <p className="mb-4 text-small text-fg-secondary">{t.help}</p>
      <ConnectorUrl />
      {grants.isPending ? (
        <div className="flex justify-center py-4">
          <Spinner />
        </div>
      ) : grants.isError ? (
        <ErrorState error={grants.error} onRetry={() => void grants.refetch()} />
      ) : grants.data.length === 0 ? (
        <p className="text-small text-fg-secondary">{t.none}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {grants.data.map((grant) => (
            <li key={grant.clientId} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-body-strong text-fg">{grant.clientName}</p>
                <p className="text-small text-fg-secondary">
                  {t.since(formatLongDate(localDay(grant.grantedAt)))}
                </p>
              </div>
              <Button variant="secondary" onClick={() => setTarget(grant)}>
                <Unplug strokeWidth={1.75} aria-hidden />
                {t.revoke}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={target !== null}
        onOpenChange={(open) => !open && setTarget(null)}
        title={t.confirmTitle}
        description={t.confirm(target?.clientName ?? '')}
        confirmLabel={t.revoke}
        onConfirm={onConfirm}
        pending={revoke.isPending}
        loadingText={t.revoking}
      />
    </section>
  )
}

/** Adresse du connecteur à coller dans Claude, avec un bouton « Copier ». */
function ConnectorUrl() {
  const t = texts.claudeAccess.settings
  const url = `${window.location.origin}/api/mcp`

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      toast(t.copied)
    } catch {
      toast.error(t.copyFailed)
    }
  }

  return (
    <Field label={t.urlLabel} help={t.urlHelp} className="mb-5">
      {(p) => (
        <div className="flex gap-2">
          <Input
            {...p}
            readOnly
            value={url}
            dir="ltr"
            className="min-w-0 flex-1"
            onFocus={(e) => e.currentTarget.select()}
          />
          <Button type="button" variant="secondary" onClick={() => void copy()}>
            <Copy strokeWidth={1.75} aria-hidden />
            {t.copy}
          </Button>
        </div>
      )}
    </Field>
  )
}

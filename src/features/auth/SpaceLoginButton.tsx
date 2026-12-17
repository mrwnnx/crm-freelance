import { Button } from '@/components/ui/button'
import { isSpaceLoginEnabled, startSpaceLogin } from '@/data/auth'
import { fr } from '@/i18n/fr'

/** Bouton « Se connecter avec mon compte Space » + séparateur « ou ». Rien si non configuré. */
export function SpaceLoginButton({ hint }: { hint?: string }) {
  if (!isSpaceLoginEnabled()) return null
  const t = fr.auth.space
  return (
    <div className="mb-5 flex flex-col gap-3">
      {hint && <p className="text-small text-fg-secondary">{hint}</p>}
      <Button type="button" className="w-full" onClick={() => startSpaceLogin()}>
        {t.button}
      </Button>
      <div className="flex items-center gap-3 text-small text-fg-secondary" aria-hidden="true">
        <span className="h-px flex-1 bg-border" />
        {t.or}
        <span className="h-px flex-1 bg-border" />
      </div>
    </div>
  )
}

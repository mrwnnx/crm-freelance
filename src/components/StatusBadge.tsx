import { Badge } from '@/components/ui/badge'
import type { ContactStatus } from '@/domain/contactStatus'
import { fr } from '@/i18n/fr'

export function StatusBadge({ status }: { status: ContactStatus }) {
  return <Badge tone={status === 'client' ? 'success' : 'info'}>{fr.status[status]}</Badge>
}

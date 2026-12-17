import { Badge } from '@/components/ui/badge'
import type { ContactStatus } from '@/domain/contactStatus'
import { m } from '@/i18n'

export function StatusBadge({ status }: { status: ContactStatus }) {
  return <Badge tone={status === 'client' ? 'success' : 'info'}>{m.status[status]}</Badge>
}

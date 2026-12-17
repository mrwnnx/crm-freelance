import { Badge } from '@/components/ui/badge'
import type { ContactStatus } from '@/domain/contactStatus'
import { texts } from '@/i18n'

export function StatusBadge({ status }: { status: ContactStatus }) {
  return <Badge tone={status === 'client' ? 'success' : 'info'}>{texts.status[status]}</Badge>
}

import { ComingSoon } from '@/components/ComingSoon'
import { PageHeader } from '@/components/PageHeader'
import { fr } from '@/i18n/fr'

export function ContactDetailPage() {
  const page = fr.pages.contactDetail
  return (
    <>
      <PageHeader title={page.title} />
      <ComingSoon />
    </>
  )
}

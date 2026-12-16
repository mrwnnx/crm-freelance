import { ComingSoon } from '@/components/ComingSoon'
import { PageHeader } from '@/components/PageHeader'
import { fr } from '@/i18n/fr'

export function OpportunityDetailPage() {
  const page = fr.pages.opportunityDetail
  return (
    <>
      <PageHeader title={page.title} />
      <ComingSoon />
    </>
  )
}

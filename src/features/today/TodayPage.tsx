import { ComingSoon } from '@/components/ComingSoon'
import { PageHeader } from '@/components/PageHeader'
import { fr } from '@/i18n/fr'

export function TodayPage() {
  const page = fr.pages.today
  return (
    <>
      <PageHeader title={page.title} subtitle={page.subtitle} />
      <ComingSoon />
    </>
  )
}

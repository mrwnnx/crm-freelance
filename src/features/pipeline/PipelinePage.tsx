import { ComingSoon } from '@/components/ComingSoon'
import { PageHeader } from '@/components/PageHeader'
import { fr } from '@/i18n/fr'

export function PipelinePage() {
  const page = fr.pages.pipeline
  return (
    <>
      <PageHeader title={page.title} subtitle={page.subtitle} />
      <ComingSoon />
    </>
  )
}

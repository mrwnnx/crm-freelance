import { ComingSoon } from '@/components/ComingSoon'
import { PageHeader } from '@/components/PageHeader'
import { fr } from '@/i18n/fr'

export function ContactsPage() {
  const page = fr.pages.contacts
  return (
    <>
      <PageHeader title={page.title} subtitle={page.subtitle} />
      <ComingSoon />
    </>
  )
}

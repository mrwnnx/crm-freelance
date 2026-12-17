import { SearchX } from 'lucide-react'
import { Link } from 'react-router'

import { EmptyState } from '@/components/EmptyState'
import { Button } from '@/components/ui/button'
import { texts } from '@/i18n'

export function NotFoundPage() {
  const page = texts.pages.notFound
  return (
    <EmptyState
      icon={SearchX}
      headingLevel={1}
      title={page.title}
      description={page.subtitle}
      action={
        <Button asChild>
          <Link to="/">{page.backHome}</Link>
        </Button>
      }
    />
  )
}

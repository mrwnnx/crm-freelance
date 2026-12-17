import { QueryClient } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'

import { LocaleBoundary } from '@/app/LocaleBoundary'
import { Providers } from '@/app/providers'
import { routes } from '@/app/routes'

/** Monte toute l'application sur une route. Les modules `@/data/*` doivent être mockés. */
export function renderApp(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const utils = render(
    <Providers queryClient={queryClient}>
      <LocaleBoundary>
        <RouterProvider router={router} />
      </LocaleBoundary>
    </Providers>,
  )
  return { router, queryClient, ...utils }
}

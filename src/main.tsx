import '@fontsource-variable/inter'
import './index.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'

import { Providers } from './app/providers'
import { LocaleBoundary } from './app/LocaleBoundary'
import { router } from './app/router'
import { listenForInstallPrompt, registerServiceWorker } from './lib/pwa'

listenForInstallPrompt()
registerServiceWorker()

const root = document.getElementById('root')
if (!root) throw new Error('#root introuvable')

createRoot(root).render(
  <StrictMode>
    <Providers>
      <LocaleBoundary>
        <RouterProvider router={router} />
      </LocaleBoundary>
    </Providers>
  </StrictMode>,
)

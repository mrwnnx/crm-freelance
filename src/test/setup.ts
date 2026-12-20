import '@testing-library/jest-dom/vitest'

import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'

import { applyLanguage } from '@/i18n'

import { resetDb } from './fakeDb'

// Toutes les fonctions d'accès aux données sont remplacées par un faux backend en mémoire.
vi.mock('@/data/auth', async () => (await import('./fakeDb')).fakeAuth)
vi.mock('@/data/profile', async () => (await import('./fakeDb')).fakeProfile)
vi.mock('@/data/stages', async () => (await import('./fakeDb')).fakeStages)
vi.mock('@/data/contacts', async () => (await import('./fakeDb')).fakeContacts)
vi.mock('@/data/opportunities', async () => (await import('./fakeDb')).fakeOpportunities)
vi.mock('@/data/activities', async () => (await import('./fakeDb')).fakeActivities)
vi.mock('@/data/templates', async () => (await import('./fakeDb')).fakeTemplates)
vi.mock('@/data/oauth', async () => (await import('./fakeDb')).fakeOAuth)
vi.mock('@/lib/navigation', () => ({ leaveTo: vi.fn() }))

beforeEach(() => {
  // Remet chaque vi.fn() sur son implémentation d'origine (faux backend).
  vi.resetAllMocks()
  resetDb()
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  document.documentElement.classList.remove('dark')
  applyLanguage('fr')
})

// Navigateur en français par défaut (jsdom annonce « en-US »).
Object.defineProperty(window.navigator, 'languages', {
  configurable: true,
  get: () => ['fr-FR'],
})

// jsdom ne fournit pas scrollTo (appelé par <ScrollRestoration>).
window.scrollTo = () => {}

// jsdom ne fournit pas matchMedia. Par défaut : écran desktop (≥ 768 px), thème clair.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: /min-width:\s*768px/.test(query),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }),
})

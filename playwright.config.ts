import { defineConfig, devices } from '@playwright/test'

/**
 * Parcours de bout en bout (docs/SPEC_MVP.md §8).
 * Ils tournent contre une base Supabase de TEST, jamais celle de production :
 *   E2E_SUPABASE_URL=… E2E_SUPABASE_ANON_KEY=… pnpm test:e2e
 * Sans ces variables, les tests sont marqués « skip ».
 * La base de test doit avoir la confirmation d'email désactivée
 * (Authentication → Sign In / Providers → Email → « Confirm email » décoché).
 * E2E_BASE_URL permet de viser une application déjà lancée (aucun serveur n'est démarré).
 */
const url = process.env.E2E_SUPABASE_URL
const anonKey = process.env.E2E_SUPABASE_ANON_KEY
const externalBaseURL = process.env.E2E_BASE_URL
const port = 5180

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  timeout: 60_000,
  use: {
    baseURL: externalBaseURL ?? `http://localhost:${port}`,
    locale: 'fr-FR',
    trace: 'off',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer:
    url && anonKey && !externalBaseURL
      ? {
          command: `pnpm exec vite --port ${port} --strictPort`,
          port,
          reuseExistingServer: !process.env.CI,
          // Sans Space : les parcours créent leur compte par email.
          env: {
            VITE_SUPABASE_URL: url,
            VITE_SUPABASE_ANON_KEY: anonKey,
            VITE_SPACE_URL: '',
            VITE_SPACE_CLIENT_ID: '',
          },
        }
      : undefined,
})

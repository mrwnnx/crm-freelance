import { defineConfig } from 'vitest/config'

/**
 * Tests d'intégration du connecteur Claude contre un Supabase local (vraie RLS, vrai
 * serveur OAuth). `pnpm test:integration` après `pnpm supabase:test:start` (docs/MCP.md).
 * Sans SUPABASE_URL / SUPABASE_ANON_KEY, les tests sont ignorés.
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/integration/**/*.test.ts'],
    testTimeout: 30_000,
    hookTimeout: 60_000,
    fileParallelism: false,
  },
})

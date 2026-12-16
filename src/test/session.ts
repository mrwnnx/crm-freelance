import type { Session } from '@supabase/supabase-js'

export const TEST_USER_ID = '00000000-0000-0000-0000-000000000001'

export function fakeSession(email = 'sarra@exemple.tn'): Session {
  return {
    access_token: 'token',
    refresh_token: 'refresh',
    expires_in: 3600,
    token_type: 'bearer',
    user: {
      id: TEST_USER_ID,
      email,
      app_metadata: {},
      user_metadata: {},
      aud: 'authenticated',
      created_at: '2026-12-01T00:00:00Z',
    },
  }
}

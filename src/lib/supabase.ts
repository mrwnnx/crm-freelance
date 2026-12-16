import { createClient } from '@supabase/supabase-js'

import type { Database } from '@/types/database'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/** false si les variables d'environnement manquent : l'écran de connexion l'indique. */
export const isSupabaseConfigured = Boolean(url && anonKey)

/** Client public (clé « anon »). La sécurité repose sur la Row Level Security. */
export const supabase = createClient<Database>(
  url || 'http://localhost:54321',
  anonKey || 'missing-anon-key',
  {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  },
)

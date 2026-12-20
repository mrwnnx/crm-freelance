/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_ANON_KEY: string
  /** Adresse du site Space Academy (WordPress), ex. https://space.academy. Optionnel. */
  readonly VITE_SPACE_URL?: string
  /** Client ID créé dans WP OAuth Server (public). Optionnel. */
  readonly VITE_SPACE_CLIENT_ID?: string
  /** « 1 » : formulaire email à la place du bouton Space (aperçu de test). Optionnel. */
  readonly VITE_EMAIL_LOGIN?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

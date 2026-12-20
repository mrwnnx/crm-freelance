import type { AuthChangeEvent, Session } from '@supabase/supabase-js'

import {
  buildSpaceAuthorizeUrl,
  SPACE_CALLBACK_PATH,
  SPACE_RETURN_KEY,
  SPACE_STATE_KEY,
  safeReturnPath,
  spaceLoginEnabled,
  type SpaceLoginError,
  toSpaceLoginError,
} from '@/lib/spaceAuth'
import { supabase } from '@/lib/supabase'

function origin() {
  return window.location.origin
}

export async function getSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession()
  if (error) throw error
  return data.session
}

export function onAuthStateChange(
  callback: (event: AuthChangeEvent, session: Session | null) => void,
): () => void {
  const { data } = supabase.auth.onAuthStateChange(callback)
  return () => data.subscription.unsubscribe()
}

export async function signIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
}

/**
 * Lève `user_already_exists` si l'email est déjà inscrit (Supabase renvoie alors un faux utilisateur).
 * `needsConfirmation` vaut false quand le projet ne demande pas de confirmer l'email (session ouverte).
 */
export async function signUp(
  firstName: string,
  email: string,
  password: string,
): Promise<{ needsConfirmation: boolean }> {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { first_name: firstName }, emailRedirectTo: `${origin()}/` },
  })
  if (error) throw error
  if (data.user && data.user.identities?.length === 0) {
    throw Object.assign(new Error('User already registered'), { code: 'user_already_exists' })
  }
  return { needsConfirmation: !data.session }
}

export async function resendSignupEmail(email: string) {
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email,
    options: { emailRedirectTo: `${origin()}/` },
  })
  if (error) throw error
}

export async function sendPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin()}/nouveau-mot-de-passe`,
  })
  if (error) throw error
}

export async function updatePassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw error
}

export async function signOut() {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

const spaceUrl = import.meta.env.VITE_SPACE_URL
const spaceClientId = import.meta.env.VITE_SPACE_CLIENT_ID

/** true quand le bouton « Se connecter avec mon compte Space » doit apparaître. */
export function isSpaceLoginEnabled(): boolean {
  return spaceLoginEnabled({
    spaceUrl,
    clientId: spaceClientId,
    emailLogin: import.meta.env.VITE_EMAIL_LOGIN,
  })
}

function randomState(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Envoie la personne sur le site Space pour qu'elle se connecte.
 * `returnTo` : page du CRM à rouvrir au retour (ex. la page d'accord pour Claude).
 */
export function startSpaceLogin(returnTo?: string): void {
  if (!spaceUrl || !spaceClientId) return
  const state = randomState()
  sessionStorage.setItem(SPACE_STATE_KEY, state)
  const back = safeReturnPath(returnTo)
  if (back) sessionStorage.setItem(SPACE_RETURN_KEY, back)
  else sessionStorage.removeItem(SPACE_RETURN_KEY)
  window.location.assign(
    buildSpaceAuthorizeUrl({
      spaceUrl,
      clientId: spaceClientId,
      redirectUri: `${origin()}${SPACE_CALLBACK_PATH}`,
      state,
    }),
  )
}

/**
 * Au retour du site Space : la fonction `space-login` échange le code, vérifie l'accès Sales
 * et renvoie un jeton de connexion à usage unique, qu'on transforme en session.
 */
export async function completeSpaceLogin(params: {
  code: string | null
  state: string | null
  error: string | null
}): Promise<{ error: SpaceLoginError | null; returnTo?: string }> {
  const expected = sessionStorage.getItem(SPACE_STATE_KEY)
  sessionStorage.removeItem(SPACE_STATE_KEY)
  const returnTo = safeReturnPath(sessionStorage.getItem(SPACE_RETURN_KEY)) ?? undefined
  sessionStorage.removeItem(SPACE_RETURN_KEY)
  if (params.error) return { error: toSpaceLoginError(params.error) }
  if (!params.code) return { error: 'missing_code' }
  if (!expected || params.state !== expected) return { error: 'state_mismatch' }

  const { data, error } = await supabase.functions.invoke<{
    token_hash?: string
    error?: string
  }>('space-login', {
    body: { code: params.code, redirect_uri: `${origin()}${SPACE_CALLBACK_PATH}` },
  })
  if (error || !data) return { error: 'unknown' }
  if (!data.token_hash) return { error: toSpaceLoginError(data.error) }

  const { error: otpError } = await supabase.auth.verifyOtp({
    token_hash: data.token_hash,
    type: 'email',
  })
  if (otpError) return { error: 'unknown' }
  return { error: null, returnTo }
}

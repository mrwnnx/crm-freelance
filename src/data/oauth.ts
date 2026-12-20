/**
 * Accès de Claude (connecteur MCP) : page d'accord et liste des accès donnés.
 * Supabase sert de serveur d'autorisation OAuth 2.1 (Authentication → OAuth Server).
 */
import { supabase } from '@/lib/supabase'

export type ConsentRequest =
  | {
      kind: 'consent'
      authorizationId: string
      clientId: string
      clientName: string
      redirectUri: string
      email: string
    }
  /** Déjà autorisé : Supabase donne directement l'adresse de retour. */
  | { kind: 'redirect'; redirectUrl: string }

export type ClaudeGrant = { clientId: string; clientName: string; grantedAt: string }

export async function getConsentRequest(authorizationId: string): Promise<ConsentRequest> {
  const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(authorizationId)
  if (error) throw error
  if ('redirect_url' in data) return { kind: 'redirect', redirectUrl: data.redirect_url }
  return {
    kind: 'consent',
    authorizationId: data.authorization_id,
    clientId: data.client.id,
    clientName: data.client.name,
    redirectUri: data.redirect_uri,
    email: data.user.email,
  }
}

/** Renvoie l'adresse de retour (avec le code) vers laquelle envoyer le navigateur. */
export async function approveConsent(authorizationId: string): Promise<string> {
  const { data, error } = await supabase.auth.oauth.approveAuthorization(authorizationId, {
    skipBrowserRedirect: true,
  })
  if (error) throw error
  return data.redirect_url
}

export async function denyConsent(authorizationId: string): Promise<string> {
  const { data, error } = await supabase.auth.oauth.denyAuthorization(authorizationId, {
    skipBrowserRedirect: true,
  })
  if (error) throw error
  return data.redirect_url
}

export async function listClaudeGrants(): Promise<ClaudeGrant[]> {
  const { data, error } = await supabase.auth.oauth.listGrants()
  if (error) throw error
  return data.map((g) => ({
    clientId: g.client.id,
    clientName: g.client.name,
    grantedAt: g.granted_at,
  }))
}

/** Retire l'accès : sessions et jetons de renouvellement supprimés côté Supabase. */
export async function revokeClaudeGrant(clientId: string): Promise<void> {
  const { error } = await supabase.auth.oauth.revokeGrant({ clientId })
  if (error) throw error
}

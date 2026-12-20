/**
 * Lectures Supabase du serveur MCP. Le client reçu est TOUJOURS créé avec le jeton de
 * l'utilisateur : la RLS ne renvoie que ses lignes. Aucun filtre `user_id` ici (CLAUDE.md).
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Activity, Contact, Database, Opportunity, Profile, Stage } from '../types/database.js'
import { dataError, ToolError } from './errors.js'

export type Db = SupabaseClient<Database>

/** Plafond de lignes chargées par table (le CRM importe au plus 2 000 contacts à la fois). */
export const MAX_ROWS = 5000

export async function loadProfile(db: Db): Promise<Profile> {
  const { data, error } = await db.from('profiles').select('*').maybeSingle()
  if (error) throw dataError(error)
  if (!data) throw new ToolError('unavailable')
  return data
}

export async function loadStages(db: Db): Promise<Stage[]> {
  const { data, error } = await db.from('stages').select('*').order('position')
  if (error) throw dataError(error)
  return data
}

export async function loadContacts(db: Db): Promise<Contact[]> {
  const { data, error } = await db.from('contacts').select('*').order('name').limit(MAX_ROWS)
  if (error) throw dataError(error)
  return data
}

export async function loadOpportunities(db: Db): Promise<Opportunity[]> {
  const { data, error } = await db
    .from('opportunities')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(MAX_ROWS)
  if (error) throw dataError(error)
  return data
}

export async function loadContact(db: Db, id: string): Promise<Contact> {
  const { data, error } = await db.from('contacts').select('*').eq('id', id).maybeSingle()
  if (error) throw dataError(error)
  if (!data) throw new ToolError('not_found', 'Je ne trouve pas ce contact dans ton CRM.')
  return data
}

export async function loadContactOpportunities(db: Db, contactId: string): Promise<Opportunity[]> {
  const { data, error } = await db
    .from('opportunities')
    .select('*')
    .eq('contact_id', contactId)
    .order('created_at', { ascending: false })
  if (error) throw dataError(error)
  return data
}

export async function loadContactActivities(
  db: Db,
  contactId: string,
  limit: number,
): Promise<Activity[]> {
  const { data, error } = await db
    .from('activities')
    .select('*')
    .eq('contact_id', contactId)
    .order('occurred_at', { ascending: false })
    .limit(limit)
  if (error) throw dataError(error)
  return data
}

export async function loadOpportunity(db: Db, id: string): Promise<Opportunity> {
  const { data, error } = await db.from('opportunities').select('*').eq('id', id).maybeSingle()
  if (error) throw dataError(error)
  if (!data) throw new ToolError('not_found', 'Je ne trouve pas cette opportunité dans ton CRM.')
  return data
}

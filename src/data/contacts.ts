import { supabase } from '@/lib/supabase'
import type { Contact, TablesInsert, TablesUpdate } from '@/types/database'

const LIST_SELECT =
  '*, opportunities(id, stage_id, next_action_date, stage:stages(kind)), activities(occurred_at)' as const

/** Contacts avec leurs opportunités (pour le statut) et la date du dernier échange. */
export async function listContacts() {
  const { data, error } = await supabase
    .from('contacts')
    .select(LIST_SELECT)
    .order('name')
    .order('occurred_at', { referencedTable: 'activities', ascending: false })
    .limit(1, { referencedTable: 'activities' })
  if (error) throw error
  return data
}

export type ContactListItem = Awaited<ReturnType<typeof listContacts>>[number]

export async function getContact(id: string): Promise<Contact | null> {
  const { data, error } = await supabase.from('contacts').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return data
}

export type ContactInput = Omit<
  TablesInsert<'contacts'>,
  'id' | 'user_id' | 'created_at' | 'updated_at'
>

export async function createContact(input: ContactInput): Promise<Contact> {
  const { data, error } = await supabase.from('contacts').insert(input).select('*').single()
  if (error) throw error
  return data
}

/** Import CSV : un lot (100 au plus) en une requête. */
export async function createContacts(inputs: ContactInput[]): Promise<number> {
  if (inputs.length === 0) return 0
  const { error, count } = await supabase.from('contacts').insert(inputs, { count: 'exact' })
  if (error) throw error
  return count ?? inputs.length
}

export async function updateContact(
  id: string,
  patch: Omit<TablesUpdate<'contacts'>, 'id' | 'user_id'>,
): Promise<Contact> {
  const { data, error } = await supabase
    .from('contacts')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw error
  return data
}

export async function deleteContact(id: string): Promise<void> {
  const { error } = await supabase.from('contacts').delete().eq('id', id)
  if (error) throw error
}

/** Nombre d'opportunités et d'échanges supprimés avec le contact. */
export async function countContactDependencies(id: string) {
  const [opps, acts] = await Promise.all([
    supabase
      .from('opportunities')
      .select('id', { count: 'exact', head: true })
      .eq('contact_id', id),
    supabase.from('activities').select('id', { count: 'exact', head: true }).eq('contact_id', id),
  ])
  if (opps.error) throw opps.error
  if (acts.error) throw acts.error
  return { opportunities: opps.count ?? 0, activities: acts.count ?? 0 }
}

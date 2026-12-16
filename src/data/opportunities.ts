import { supabase } from '@/lib/supabase'
import type { Opportunity, TablesInsert, TablesUpdate } from '@/types/database'

const SELECT = '*, contact:contacts(id, name, company, phone, email)' as const

export async function listOpportunities() {
  const { data, error } = await supabase
    .from('opportunities')
    .select(SELECT)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export type OpportunityWithContact = Awaited<ReturnType<typeof listOpportunities>>[number]

export async function getOpportunity(id: string): Promise<OpportunityWithContact | null> {
  const { data, error } = await supabase
    .from('opportunities')
    .select(SELECT)
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function listOpportunitiesForContact(contactId: string): Promise<Opportunity[]> {
  const { data, error } = await supabase
    .from('opportunities')
    .select('*')
    .eq('contact_id', contactId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export type OpportunityInput = Omit<
  TablesInsert<'opportunities'>,
  'id' | 'user_id' | 'created_at' | 'updated_at' | 'won_at' | 'lost_at'
>

export async function createOpportunity(input: OpportunityInput): Promise<Opportunity> {
  const { data, error } = await supabase.from('opportunities').insert(input).select('*').single()
  if (error) throw error
  return data
}

/** Ne change jamais l'étape : utiliser moveOpportunityToStage. */
export type OpportunityPatch = Omit<
  TablesUpdate<'opportunities'>,
  'id' | 'user_id' | 'stage_id' | 'won_at' | 'lost_at'
>

export async function updateOpportunity(id: string, patch: OpportunityPatch): Promise<Opportunity> {
  const { data, error } = await supabase
    .from('opportunities')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw error
  return data
}

export async function deleteOpportunity(id: string): Promise<void> {
  const { error } = await supabase.from('opportunities').delete().eq('id', id)
  if (error) throw error
}

/** Seule façon de changer d'étape : la fonction SQL applique les règles et journalise. */
export async function moveOpportunityToStage(opportunityId: string, stageId: string) {
  const { data, error } = await supabase.rpc('move_opportunity_to_stage', {
    p_opportunity_id: opportunityId,
    p_stage_id: stageId,
  })
  if (error) throw error
  return data
}

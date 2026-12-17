import { supabase } from '@/lib/supabase'
import type { Stage, TablesUpdate } from '@/types/database'

export async function listStages(): Promise<Stage[]> {
  const { data, error } = await supabase.from('stages').select('*').order('position')
  if (error) throw error
  return data
}

export type StageInput = Pick<Stage, 'name' | 'position' | 'default_probability'>

/** Nouvelle étape « en cours » (Gagné et Perdu existent déjà). */
export async function createStage(input: StageInput): Promise<Stage> {
  const { data, error } = await supabase
    .from('stages')
    .insert({ ...input, kind: 'open' })
    .select('*')
    .single()
  if (error) throw error
  return data
}

export type StagePatch = Pick<TablesUpdate<'stages'>, 'name' | 'default_probability'>

export async function updateStage(id: string, patch: StagePatch): Promise<Stage> {
  const { data, error } = await supabase
    .from('stages')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw error
  return data
}

/** Refusée par la base (on delete restrict) si l'étape contient encore des opportunités. */
export async function deleteStage(id: string): Promise<void> {
  const { error } = await supabase.from('stages').delete().eq('id', id)
  if (error) throw error
}

/** Renumérote toutes les étapes dans l'ordre donné (une transaction). */
export async function reorderStages(ids: string[]): Promise<void> {
  const { error } = await supabase.rpc('reorder_stages', { p_stage_ids: ids })
  if (error) throw error
}

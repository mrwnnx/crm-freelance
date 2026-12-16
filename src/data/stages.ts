import { supabase } from '@/lib/supabase'
import type { Stage } from '@/types/database'

export async function listStages(): Promise<Stage[]> {
  const { data, error } = await supabase.from('stages').select('*').order('position')
  if (error) throw error
  return data
}

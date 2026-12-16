import { supabase } from '@/lib/supabase'
import type { Activity, TablesInsert } from '@/types/database'

export async function listActivities(filter: {
  contactId?: string
  opportunityId?: string
}): Promise<Activity[]> {
  let query = supabase.from('activities').select('*')
  if (filter.contactId) query = query.eq('contact_id', filter.contactId)
  if (filter.opportunityId) query = query.eq('opportunity_id', filter.opportunityId)
  const { data, error } = await query.order('occurred_at', { ascending: false })
  if (error) throw error
  return data
}

export type ActivityInput = Omit<TablesInsert<'activities'>, 'id' | 'user_id' | 'created_at'>

export async function createActivity(input: ActivityInput): Promise<Activity> {
  const { data, error } = await supabase.from('activities').insert(input).select('*').single()
  if (error) throw error
  return data
}

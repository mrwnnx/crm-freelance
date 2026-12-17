import { supabase } from '@/lib/supabase'
import type { Profile, TablesUpdate } from '@/types/database'

/** La RLS ne renvoie que la ligne de l'utilisateur connecté. */
export async function getProfile(): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select('*').maybeSingle()
  if (error) throw error
  return data
}

export type ProfilePatch = Pick<
  TablesUpdate<'profiles'>,
  | 'first_name'
  | 'default_currency'
  | 'follow_up_default_days'
  | 'default_country_code'
  | 'monthly_goal_minor'
  | 'monthly_charges_minor'
  | 'working_days_per_month'
  | 'language'
>

export async function updateProfile(id: string, patch: ProfilePatch): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw error
  return data
}

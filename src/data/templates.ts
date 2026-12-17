import { supabase } from '@/lib/supabase'
import type { MessageTemplate, TablesInsert, TablesUpdate } from '@/types/database'

export async function listTemplates(): Promise<MessageTemplate[]> {
  const { data, error } = await supabase
    .from('message_templates')
    .select('*')
    .order('channel')
    .order('position')
    .order('created_at')
  if (error) throw error
  return data
}

export type TemplateInput = Pick<
  TablesInsert<'message_templates'>,
  'name' | 'channel' | 'subject' | 'body' | 'position'
>

export async function createTemplate(input: TemplateInput): Promise<MessageTemplate> {
  const { data, error } = await supabase
    .from('message_templates')
    .insert(input)
    .select('*')
    .single()
  if (error) throw error
  return data
}

export type TemplatePatch = Pick<
  TablesUpdate<'message_templates'>,
  'name' | 'subject' | 'body' | 'position'
>

export async function updateTemplate(id: string, patch: TemplatePatch): Promise<MessageTemplate> {
  const { data, error } = await supabase
    .from('message_templates')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw error
  return data
}

export async function deleteTemplate(id: string): Promise<void> {
  const { error } = await supabase.from('message_templates').delete().eq('id', id)
  if (error) throw error
}

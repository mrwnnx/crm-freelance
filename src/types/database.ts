/**
 * Types écrits à la main depuis supabase/migrations/0001_init.sql à 0005_mcp_writes.sql,
 * au format de `supabase gen types typescript`.
 * À régénérer (ou mettre à jour) à chaque nouvelle migration.
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  __InternalSupabase: { PostgrestVersion: '12' }
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          first_name: string | null
          default_currency: string
          default_country_code: string
          follow_up_default_days: number
          monthly_goal_minor: number | null
          monthly_charges_minor: number | null
          working_days_per_month: number
          language: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          first_name?: string | null
          default_currency?: string
          default_country_code?: string
          follow_up_default_days?: number
          monthly_goal_minor?: number | null
          monthly_charges_minor?: number | null
          working_days_per_month?: number
          language?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          first_name?: string | null
          default_currency?: string
          default_country_code?: string
          follow_up_default_days?: number
          monthly_goal_minor?: number | null
          monthly_charges_minor?: number | null
          working_days_per_month?: number
          language?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      stages: {
        Row: {
          id: string
          user_id: string
          name: string
          position: number
          kind: Database['public']['Enums']['stage_kind']
          default_probability: number
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          name: string
          position: number
          kind?: Database['public']['Enums']['stage_kind']
          default_probability: number
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          position?: number
          kind?: Database['public']['Enums']['stage_kind']
          default_probability?: number
          created_at?: string
        }
        Relationships: []
      }
      contacts: {
        Row: {
          id: string
          user_id: string
          name: string
          company: string | null
          phone: string | null
          email: string | null
          source: Database['public']['Enums']['contact_source']
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          name: string
          company?: string | null
          phone?: string | null
          email?: string | null
          source?: Database['public']['Enums']['contact_source']
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          company?: string | null
          phone?: string | null
          email?: string | null
          source?: Database['public']['Enums']['contact_source']
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      opportunities: {
        Row: {
          id: string
          user_id: string
          contact_id: string
          stage_id: string
          title: string
          amount_minor: number
          currency: string
          probability: number
          probability_overridden: boolean
          expected_close_date: string | null
          next_action_date: string | null
          next_action_note: string | null
          won_at: string | null
          lost_at: string | null
          lost_reason: Database['public']['Enums']['lost_reason'] | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          contact_id: string
          stage_id: string
          title: string
          amount_minor?: number
          currency?: string
          probability: number
          probability_overridden?: boolean
          expected_close_date?: string | null
          next_action_date?: string | null
          next_action_note?: string | null
          won_at?: string | null
          lost_at?: string | null
          lost_reason?: Database['public']['Enums']['lost_reason'] | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          contact_id?: string
          stage_id?: string
          title?: string
          amount_minor?: number
          currency?: string
          probability?: number
          probability_overridden?: boolean
          expected_close_date?: string | null
          next_action_date?: string | null
          next_action_note?: string | null
          won_at?: string | null
          lost_at?: string | null
          lost_reason?: Database['public']['Enums']['lost_reason'] | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'opportunities_contact_id_fkey'
            columns: ['contact_id']
            isOneToOne: false
            referencedRelation: 'contacts'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'opportunities_stage_id_fkey'
            columns: ['stage_id']
            isOneToOne: false
            referencedRelation: 'stages'
            referencedColumns: ['id']
          },
        ]
      }
      activities: {
        Row: {
          id: string
          user_id: string
          contact_id: string
          opportunity_id: string | null
          type: Database['public']['Enums']['activity_type']
          outcome: Database['public']['Enums']['activity_outcome'] | null
          note: string | null
          occurred_at: string
          auto: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          contact_id: string
          opportunity_id?: string | null
          type: Database['public']['Enums']['activity_type']
          outcome?: Database['public']['Enums']['activity_outcome'] | null
          note?: string | null
          occurred_at?: string
          auto?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          contact_id?: string
          opportunity_id?: string | null
          type?: Database['public']['Enums']['activity_type']
          outcome?: Database['public']['Enums']['activity_outcome'] | null
          note?: string | null
          occurred_at?: string
          auto?: boolean
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'activities_contact_id_fkey'
            columns: ['contact_id']
            isOneToOne: false
            referencedRelation: 'contacts'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'activities_opportunity_id_fkey'
            columns: ['opportunity_id']
            isOneToOne: false
            referencedRelation: 'opportunities'
            referencedColumns: ['id']
          },
        ]
      }
      message_templates: {
        Row: {
          id: string
          user_id: string
          name: string
          channel: Database['public']['Enums']['template_channel']
          subject: string | null
          body: string
          position: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          name: string
          channel: Database['public']['Enums']['template_channel']
          subject?: string | null
          body: string
          position?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          channel?: Database['public']['Enums']['template_channel']
          subject?: string | null
          body?: string
          position?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      mcp_audit_log: {
        Row: {
          id: number
          user_id: string
          client_id: string
          tool: string
          object_type: 'contact' | 'opportunity' | 'activity'
          object_id: string | null
          created_at: string
        }
        Insert: { [_ in never]: never }
        Update: { [_ in never]: never }
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      move_opportunity_to_stage: {
        Args: { p_opportunity_id: string; p_stage_id: string }
        Returns: Database['public']['Tables']['opportunities']['Row']
      }
      reorder_stages: {
        Args: { p_stage_ids: string[] }
        Returns: undefined
      }
      mcp_begin: {
        Args: { p_limit?: number }
        Returns: string
      }
      mcp_move_opportunity: {
        Args: {
          p_opportunity_id: string
          p_stage_id: string
          p_lost_reason?: Database['public']['Enums']['lost_reason'] | null
        }
        Returns: Database['public']['Tables']['opportunities']['Row']
      }
    }
    Enums: {
      stage_kind: 'open' | 'won' | 'lost'
      contact_source:
        | 'instagram'
        | 'linkedin'
        | 'facebook'
        | 'tiktok'
        | 'bouche_a_oreille'
        | 'site_web'
        | 'evenement'
        | 'email'
        | 'autre'
      activity_type: 'call' | 'whatsapp' | 'email' | 'meeting' | 'note' | 'stage_change' | 'created'
      activity_outcome: 'interested' | 'no_answer' | 'refused'
      template_channel: 'whatsapp' | 'email'
      lost_reason: 'price' | 'timing' | 'competitor' | 'no_answer' | 'not_a_fit' | 'other'
    }
    CompositeTypes: { [_ in never]: never }
  }
}

type PublicSchema = Database['public']
export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row']
export type TablesInsert<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Insert']
export type TablesUpdate<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Update']
export type Enums<T extends keyof PublicSchema['Enums']> = PublicSchema['Enums'][T]

export type Profile = Tables<'profiles'>
export type Stage = Tables<'stages'>
export type Contact = Tables<'contacts'>
export type Opportunity = Tables<'opportunities'>
export type Activity = Tables<'activities'>
export type StageKind = Enums<'stage_kind'>
export type ContactSource = Enums<'contact_source'>
export type ActivityType = Enums<'activity_type'>
export type ActivityOutcome = Enums<'activity_outcome'>
export type MessageTemplate = Tables<'message_templates'>
export type TemplateChannel = Enums<'template_channel'>
export type LostReason = Enums<'lost_reason'>

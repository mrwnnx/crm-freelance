/**
 * Outils d'écriture du serveur MCP (phase 2). Toujours avec le client Supabase de la
 * personne : la RLS et les règles de 0005_mcp_writes.sql s'appliquent (pas de suppression,
 * pas de modification de contact, 300 écritures par jour au maximum, journal automatique).
 */
import { z } from 'zod'
import { findLikelyDuplicate, formatPhoneForStorage } from '../domain/contacts.js'
import { suggestNextDate } from '../domain/followUp.js'
import { fr } from '../i18n/fr.js'
import type { Activity, Contact, Database, Opportunity, Stage } from '../types/database.js'
import { describe, ToolError } from './errors.js'
import { opportunityOut } from './read.js'
import type { Db } from './repo.js'

type Source = Database['public']['Enums']['contact_source']
type LostReason = Database['public']['Enums']['lost_reason']

export const CONTACT_SOURCES = Object.keys(fr.sources) as [Source, ...Source[]]
export const LOST_REASONS = Object.keys(fr.lostReasons) as [LostReason, ...LostReason[]]
export const LOGGABLE_TYPES = ['call', 'whatsapp', 'email', 'meeting', 'note'] as const
export const OUTCOMES = ['interested', 'no_answer', 'refused'] as const

/** Erreurs levées par la base (0005) → message clair pour Claude. */
export function writeError(error: unknown): ToolError {
  const text = describe(error)
  if (text.includes('mcp_daily_limit')) {
    return new ToolError(
      'rate_limited',
      'Limite du jour atteinte : Claude peut faire 300 ajouts ou changements par jour. Réessaie demain.',
    )
  }
  if (text.includes('lost_reason_required')) {
    return new ToolError('invalid_input', 'Pour passer en Perdu, indique la raison (lost_reason).')
  }
  if (text.includes('mcp_contact_not_found') || text.includes('opportunity_not_found')) {
    return new ToolError('not_found')
  }
  if (text.includes('stage_not_found')) {
    return new ToolError('not_found', 'Je ne trouve pas cette étape dans ton pipeline.')
  }
  if (text.includes('mcp_') || text.includes('42501')) return new ToolError('forbidden')
  console.error('mcp: write failed', text)
  return new ToolError('unavailable')
}

// ---------------------------------------------------------------------------
// add_contact / add_contacts_bulk
// ---------------------------------------------------------------------------

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: () => `${max} caractères au maximum.` })
    .optional()
    .transform((v) => (v ? v : null))

export const contactInput = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: () => 'Le nom est obligatoire.' })
    .max(120, { error: () => 'Le nom fait 120 caractères au maximum.' })
    .describe('Nom de la personne'),
  company: optionalText(120).describe('Entreprise'),
  email: z
    .email({ error: () => 'Email invalide.' })
    .max(254)
    .optional()
    .transform((v) => v ?? null)
    .describe('Email'),
  phone: optionalText(40).describe('Téléphone (ex. 20 445 118 ou +33 6…)'),
  source: z
    .enum(CONTACT_SOURCES)
    .optional()
    .describe(`Origine du contact : ${CONTACT_SOURCES.join(', ')} (défaut : autre)`),
  notes: optionalText(2000).describe('Notes (ex. pourquoi ce prospect)'),
})
export type ContactInput = z.output<typeof contactInput>

function contactOut(c: Contact) {
  return {
    id: c.id,
    name: c.name,
    company: c.company,
    email: c.email,
    phone: c.phone,
    source: fr.sources[c.source],
  }
}

const DUPLICATE_FIELD = {
  email: 'même email',
  phone: 'même téléphone',
  name: 'même nom et même entreprise',
}

function toRow(input: ContactInput, countryCode: string) {
  return {
    name: input.name,
    company: input.company,
    email: input.email,
    phone: input.phone ? formatPhoneForStorage(input.phone, countryCode) : null,
    source: input.source ?? 'autre',
    notes: input.notes,
  }
}

export async function addContact(
  db: Db,
  input: ContactInput,
  existing: Contact[],
  countryCode: string,
) {
  const duplicate = findLikelyDuplicate(existing, input, countryCode)
  if (duplicate) {
    return {
      created: false,
      duplicate: true,
      reason: `Doublon probable (${DUPLICATE_FIELD[duplicate.field]}) : rien n'a été créé.`,
      contact: contactOut(duplicate.contact),
    }
  }
  const { data, error } = await db
    .from('contacts')
    .insert(toRow(input, countryCode))
    .select('*')
    .single()
  if (error) throw writeError(error)
  return { created: true, duplicate: false, contact: contactOut(data) }
}

export const MAX_BULK = 50

export async function addContactsBulk(
  db: Db,
  items: unknown[],
  existing: Contact[],
  countryCode: string,
) {
  const known = [...existing]
  const results: {
    index: number
    status: 'created' | 'duplicate' | 'error'
    contact?: ReturnType<typeof contactOut>
    message?: string
  }[] = []
  const toInsert: { index: number; row: ReturnType<typeof toRow> }[] = []

  items.forEach((item, index) => {
    const parsed = contactInput.safeParse(item)
    if (!parsed.success) {
      results.push({
        index,
        status: 'error',
        message: parsed.error.issues[0]?.message ?? 'Contact invalide.',
      })
      return
    }
    const duplicate = findLikelyDuplicate(known, parsed.data, countryCode)
    if (duplicate) {
      results.push({ index, status: 'duplicate', contact: contactOut(duplicate.contact) })
      return
    }
    const row = toRow(parsed.data, countryCode)
    toInsert.push({ index, row })
    // Pour repérer les doublons à l'intérieur du lot.
    known.push({ ...row, id: `pending-${index}` } as Contact)
  })

  for (const { index, row } of toInsert) {
    const { data, error } = await db.from('contacts').insert(row).select('*').single()
    if (error) {
      results.push({ index, status: 'error', message: writeError(error).message })
    } else {
      results.push({ index, status: 'created', contact: contactOut(data) })
    }
  }

  results.sort((a, b) => a.index - b.index)
  return {
    created: results.filter((r) => r.status === 'created').length,
    skipped_duplicates: results.filter((r) => r.status === 'duplicate').length,
    errors: results.filter((r) => r.status === 'error').length,
    results,
  }
}

// ---------------------------------------------------------------------------
// move_opportunity
// ---------------------------------------------------------------------------

export async function moveOpportunity(
  db: Db,
  input: { opportunityId: string; stage: Stage; lostReason: LostReason | null; today: string },
) {
  if (input.stage.kind === 'lost' && !input.lostReason) {
    throw new ToolError(
      'invalid_input',
      `Pour passer en Perdu, indique la raison (lost_reason) : ${LOST_REASONS.join(', ')}.`,
    )
  }
  const { data, error } = await db.rpc('mcp_move_opportunity', {
    p_opportunity_id: input.opportunityId,
    p_stage_id: input.stage.id,
    p_lost_reason: input.stage.kind === 'lost' ? input.lostReason : null,
  })
  if (error) throw writeError(error)
  const opp = data as Opportunity
  return {
    opportunity: opportunityOut(opp, input.stage, input.today),
    contact_status:
      input.stage.kind === 'won'
        ? `${fr.status.client} : le contact est maintenant client.`
        : undefined,
  }
}

// ---------------------------------------------------------------------------
// log_activity
// ---------------------------------------------------------------------------

export type LogActivityInput = {
  contactId: string
  opportunity: Opportunity | null
  opportunityStage: Stage | null
  type: (typeof LOGGABLE_TYPES)[number]
  outcome: (typeof OUTCOMES)[number] | null
  note: string | null
  /** 'default' : dans follow_up_default_days jours ; une date ; ou null : seulement proposer. */
  nextFollowUp: 'default' | string | null
  nextFollowUpNote: string | null
  followUpDefaultDays: number
  today: string
}

export async function logActivity(db: Db, input: LogActivityInput) {
  const suggested = suggestNextDate(input.today, input.followUpDefaultDays)
  if (input.nextFollowUp && input.opportunity) {
    if (input.opportunityStage?.kind !== 'open') {
      throw new ToolError(
        'invalid_input',
        'Cette opportunité est terminée : pas de relance possible. Rien n’a été noté.',
      )
    }
  }
  const { data, error } = await db
    .from('activities')
    .insert({
      contact_id: input.contactId,
      opportunity_id: input.opportunity?.id ?? null,
      type: input.type,
      outcome: input.type === 'note' ? null : input.outcome,
      note: input.note,
    })
    .select('*')
    .single()
  if (error) throw writeError(error)
  const activity = data as Activity

  let followUp: { date: string; note: string | null } | null = null
  if (input.nextFollowUp && input.opportunity) {
    const date = input.nextFollowUp === 'default' ? suggested : input.nextFollowUp
    const { error: updateError } = await db
      .from('opportunities')
      .update({ next_action_date: date, next_action_note: input.nextFollowUpNote })
      .eq('id', input.opportunity.id)
    if (updateError) throw writeError(updateError)
    followUp = { date, note: input.nextFollowUpNote }
  }

  return {
    activity: {
      id: activity.id,
      type: fr.activities.types[activity.type],
      outcome: activity.outcome ? fr.activities.outcomes[activity.outcome] : null,
      occurred_at: activity.occurred_at,
    },
    next_follow_up: followUp,
    suggested_next_follow_up: followUp
      ? undefined
      : {
          date: suggested,
          hint: input.opportunity
            ? 'Propose cette date à la personne ; avec son accord, rappelle log_activity avec next_follow_up.'
            : 'Aucune opportunité liée : la relance se fixe sur une opportunité (opportunity_id).',
        },
  }
}

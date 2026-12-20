import type { StageKind } from '@/types/database'

import { cleanPhone, toWhatsappDigits, willAddCountryCode } from './phone.js'

/** Minuscules, sans accents ni espaces superflus : « Énergie » ≈ « energie ». */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
}

type Searchable = {
  name: string
  company: string | null
  phone: string | null
  email: string | null
}

/** Recherche par nom, entreprise, email ou chiffres du téléphone. */
export function matchesContactSearch(contact: Searchable, query: string): boolean {
  const q = normalizeText(query)
  if (!q) return true
  const haystack = normalizeText(
    [contact.name, contact.company, contact.email].filter(Boolean).join(' '),
  )
  if (haystack.includes(q)) return true
  const digits = q.replace(/\D/g, '')
  return digits.length >= 3 && (contact.phone ?? '').replace(/\D/g, '').includes(digits)
}

/** « 20445118 » → « +216 20 445 118 » ; sinon la saisie nettoyée des espaces en trop. */
export function formatPhoneForStorage(raw: string, countryCode: string): string | null {
  const trimmed = raw.trim().replace(/\s+/g, ' ')
  if (!trimmed) return null
  if (willAddCountryCode(trimmed)) {
    const d = cleanPhone(trimmed)
    return `+${countryCode} ${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5)}`
  }
  return trimmed
}

type DuplicateCandidate = { id: string; name: string; email: string | null; phone: string | null }

export type Duplicate<T> = { contact: T; field: 'email' | 'phone' }

/** Avertit si un autre contact a le même email ou le même téléphone normalisé. */
export function findDuplicate<T extends DuplicateCandidate>(
  contacts: readonly T[],
  input: { email?: string | null; phone?: string | null },
  countryCode: string,
  excludeId?: string,
): Duplicate<T> | null {
  const email = input.email?.trim().toLowerCase()
  const phone = input.phone ? toWhatsappDigits(input.phone, countryCode) : null
  for (const contact of contacts) {
    if (contact.id === excludeId) continue
    if (email && contact.email?.trim().toLowerCase() === email) return { contact, field: 'email' }
    if (phone && contact.phone && toWhatsappDigits(contact.phone, countryCode) === phone) {
      return { contact, field: 'phone' }
    }
  }
  return null
}

type LikelyCandidate = DuplicateCandidate & { company: string | null }

export type LikelyDuplicate<T> = { contact: T; field: 'email' | 'phone' | 'name' }

const collapse = (value: string | null | undefined) =>
  normalizeText(value ?? '').replace(/\s+/g, ' ')

/**
 * Doublon probable pour un ajout automatique (connecteur Claude, import) : même email, même
 * téléphone, ou même nom avec la même entreprise (ou sans entreprise des deux côtés).
 */
export function findLikelyDuplicate<T extends LikelyCandidate>(
  contacts: readonly T[],
  input: { name: string; company?: string | null; email?: string | null; phone?: string | null },
  countryCode: string,
): LikelyDuplicate<T> | null {
  const exact = findDuplicate(contacts, input, countryCode)
  if (exact) return exact
  const name = collapse(input.name)
  const company = collapse(input.company)
  if (!name) return null
  const contact = contacts.find((c) => collapse(c.name) === name && collapse(c.company) === company)
  return contact ? { contact, field: 'name' } : null
}

type OpportunitySummary = { stage: { kind: StageKind } | null }

/** Nombre d'opportunités encore ouvertes. */
export function countOpenOpportunities(opportunities: readonly OpportunitySummary[]): number {
  return opportunities.filter((o) => o.stage?.kind === 'open').length
}

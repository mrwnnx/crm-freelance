/**
 * Import et export CSV de contacts (docs/SPEC_V2.md §3.4). Fonctions pures.
 * Les en-têtes et libellés sont reconnus en français et en anglais, quelle que soit
 * la langue de l'interface : un ancien fichier en français s'importe toujours.
 */
import { toWhatsappDigits } from './phone.js'
import type { ContactSource } from '@/types/database'

export const CSV_MAX_ROWS = 2000

export const CONTACT_FIELDS = ['name', 'company', 'phone', 'email', 'source', 'notes'] as const
export type ContactField = (typeof CONTACT_FIELDS)[number]
export type ColumnMapping = Partial<Record<ContactField, number>>

/** Séparateur le plus présent sur la première ligne (hors guillemets) : « ; » ou « , ». */
export function detectDelimiter(text: string): ',' | ';' {
  let commas = 0
  let semicolons = 0
  let quoted = false
  for (const char of text) {
    if (char === '"') quoted = !quoted
    else if (!quoted && (char === '\n' || char === '\r')) break
    else if (!quoted && char === ',') commas++
    else if (!quoted && char === ';') semicolons++
  }
  return semicolons > commas ? ';' : ','
}

/** Découpe un CSV (guillemets doublés, retours à la ligne dans les guillemets, BOM). */
export function parseCsv(input: string, delimiter = detectDelimiter(input)): string[][] {
  const text = input.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"'
        i++
      } else if (char === '"') quoted = false
      else field += char
    } else if (char === '"') quoted = true
    else if (char === delimiter) {
      row.push(field)
      field = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else field += char
  }
  if (field !== '' || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''))
}

/**
 * Clé de comparaison : sans accents, ni espaces, ni ponctuation.
 * Arabe : sans voyelles ni hamza (أ إ آ → ا), ة → ه, ى → ي, sans « ال » au début.
 */
const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '')
    .toLowerCase()
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^a-z\u0621-\u064a]/g, '')
    .replace(/^ال/, '')

const HEADER_ALIASES: Record<ContactField, string[]> = {
  name: ['nom', 'name', 'nomcomplet', 'fullname', 'contact', 'prenomnom', 'client', 'contactname'],
  company: [
    'entreprise',
    'societe',
    'company',
    'organisation',
    'organization',
    'marque',
    'business',
    'brand',
  ],
  phone: [
    'telephone',
    'tel',
    'phone',
    'mobile',
    'portable',
    'gsm',
    'whatsapp',
    'numero',
    'phonenumber',
    'number',
  ],
  email: ['email', 'mail', 'courriel', 'adresseemail', 'emailaddress', 'emails'],
  source: ['source', 'origine', 'canal', 'provenance', 'origin', 'channel'],
  notes: [
    'notes',
    'note',
    'commentaire',
    'commentaires',
    'remarques',
    'description',
    'comment',
    'comments',
  ],
}

// Arabe (comparé après normalisation, comme les autres).
const ARABIC_HEADERS: Record<ContactField, string[]> = {
  name: ['الاسم', 'الاسم الكامل', 'اسم جهة الاتصال', 'العميل'],
  company: ['الشركة', 'المؤسسة', 'العلامة التجارية'],
  phone: ['الهاتف', 'رقم الهاتف', 'الجوال', 'المحمول', 'واتساب', 'الرقم'],
  email: ['البريد الإلكتروني', 'البريد', 'الإيميل', 'الايميل'],
  source: ['المصدر', 'القناة'],
  notes: ['ملاحظات', 'الملاحظات', 'ملاحظة', 'تعليق', 'الوصف'],
}
for (const field of CONTACT_FIELDS)
  HEADER_ALIASES[field].push(...ARABIC_HEADERS[field].map(normalize))

/** Correspondance pré-remplie d'après les en-têtes. */
export function guessMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {}
  headers.forEach((header, index) => {
    const key = normalize(header)
    const field = CONTACT_FIELDS.find(
      (f) => mapping[f] === undefined && HEADER_ALIASES[f].includes(key),
    )
    if (field) mapping[field] = index
  })
  return mapping
}

const SOURCE_ALIASES: Record<string, ContactSource> = {
  instagram: 'instagram',
  insta: 'instagram',
  linkedin: 'linkedin',
  facebook: 'facebook',
  fb: 'facebook',
  tiktok: 'tiktok',
  boucheaoreille: 'bouche_a_oreille',
  bouche_a_oreille: 'bouche_a_oreille',
  recommandation: 'bouche_a_oreille',
  siteweb: 'site_web',
  site: 'site_web',
  web: 'site_web',
  evenement: 'evenement',
  salon: 'evenement',
  email: 'email',
  mail: 'email',
  // Anglais
  wordofmouth: 'bouche_a_oreille',
  referral: 'bouche_a_oreille',
  website: 'site_web',
  event: 'evenement',
  other: 'autre',
  autre: 'autre',
}

// Arabe
for (const [label, source] of [
  ['إنستغرام', 'instagram'],
  ['انستغرام', 'instagram'],
  ['لينكدإن', 'linkedin'],
  ['فيسبوك', 'facebook'],
  ['تيك توك', 'tiktok'],
  ['توصية', 'bouche_a_oreille'],
  ['توصية شفهية', 'bouche_a_oreille'],
  ['من شخص لآخر', 'bouche_a_oreille'],
  ['الموقع الإلكتروني', 'site_web'],
  ['موقع', 'site_web'],
  ['فعالية', 'evenement'],
  ['حدث', 'evenement'],
  ['معرض', 'evenement'],
  ['البريد الإلكتروني', 'email'],
  ['بريد', 'email'],
  ['أخرى', 'autre'],
  ['آخر', 'autre'],
] as const) {
  SOURCE_ALIASES[normalize(label)] = source
}

/** Source reconnue, sinon « autre ». */
export function parseSource(value: string): ContactSource {
  return SOURCE_ALIASES[normalize(value)] ?? 'autre'
}

export type ImportContact = {
  name: string
  company: string | null
  phone: string | null
  email: string | null
  source: ContactSource
  notes: string | null
}

export type ImportPlan = {
  /** Contacts à créer (ni sans nom, ni doublon). */
  contacts: ImportContact[]
  /** Lignes ignorées faute de nom. */
  skipped: number
  /** Doublons (même email ou même numéro, dans la base ou plus haut dans le fichier). */
  duplicates: number
  /** Lignes au-delà de la limite. */
  overLimit: number
}

const phoneKey = (phone: string, countryCode: string) =>
  toWhatsappDigits(phone, countryCode) ?? phone.replace(/\D/g, '')

/** Prépare l'import : `rows` sans la ligne d'en-têtes. */
export function planImport(input: {
  rows: string[][]
  mapping: ColumnMapping
  existing: { email: string | null; phone: string | null }[]
  countryCode: string
}): ImportPlan {
  const { rows, mapping, existing, countryCode } = input
  const cell = (row: string[], field: ContactField) => {
    const index = mapping[field]
    const value = index === undefined ? '' : (row[index] ?? '').trim()
    return value === '' ? null : value
  }
  const emails = new Set(existing.flatMap((c) => (c.email ? [c.email.toLowerCase()] : [])))
  const phones = new Set(existing.flatMap((c) => (c.phone ? [phoneKey(c.phone, countryCode)] : [])))

  const plan: ImportPlan = {
    contacts: [],
    skipped: 0,
    duplicates: 0,
    overLimit: Math.max(0, rows.length - CSV_MAX_ROWS),
  }
  for (const row of rows.slice(0, CSV_MAX_ROWS)) {
    const name = cell(row, 'name')
    if (!name) {
      plan.skipped++
      continue
    }
    const email = cell(row, 'email')
    const phone = cell(row, 'phone')
    const emailKey = email?.toLowerCase()
    const phoneValue = phone ? phoneKey(phone, countryCode) : null
    if ((emailKey && emails.has(emailKey)) || (phoneValue && phones.has(phoneValue))) {
      plan.duplicates++
      continue
    }
    if (emailKey) emails.add(emailKey)
    if (phoneValue) phones.add(phoneValue)
    const source = cell(row, 'source')
    plan.contacts.push({
      name: name.slice(0, 120),
      company: cell(row, 'company'),
      phone,
      email,
      source: source ? parseSource(source) : 'autre',
      notes: cell(row, 'notes'),
    })
  }
  return plan
}

/** En-têtes des colonnes, dans la langue de l'interface (`texts.csv.headers`). */
export type CsvHeaders = Record<ContactField | 'status', string>

/** Contenu du fichier modèle « modele-contacts.csv ». `sample` : ligne d'exemple. */
export function templateCsv(headers: CsvHeaders, sample: Record<ContactField, string>): string {
  return [
    CONTACT_FIELDS.map((f) => csvCell(headers[f])).join(';'),
    CONTACT_FIELDS.map((f) => csvCell(sample[f])).join(';'),
    '',
  ].join('\r\n')
}

export type ExportContactRow = {
  name: string
  company: string | null
  phone: string | null
  email: string | null
  source: string
  status: string
  notes: string | null
}

/** Cellule CSV : entre guillemets si elle contient ; " ou un retour à la ligne. */
function csvCell(value: string | null): string {
  const text = value ?? ''
  return /[;"\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** Export de la liste des contacts (mêmes colonnes que le modèle d'import, + Statut). */
export function contactsToCsv(rows: ExportContactRow[], headers: CsvHeaders): string {
  const columns = ['name', 'company', 'phone', 'email', 'source', 'status', 'notes'] as const
  const lines = [
    columns.map((c) => csvCell(headers[c])).join(';'),
    ...rows.map((r) =>
      [r.name, r.company, r.phone, r.email, r.source, r.status, r.notes].map(csvCell).join(';'),
    ),
  ]
  return lines.join('\r\n') + '\r\n'
}

/** Découpe en lots (import par 100). */
export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size))
  return out
}

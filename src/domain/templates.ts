/** Modèles de messages de relance (docs/SPEC_V2.md §3.1). Fonctions pures. */
import { formatMoney } from './money.js'
import { toWhatsappDigits } from './phone.js'

export const TEMPLATE_VARIABLES = [
  'prenom',
  'nom_complet',
  'entreprise',
  'projet',
  'montant',
  'mon_prenom',
] as const
export type TemplateVariable = (typeof TEMPLATE_VARIABLES)[number]

/**
 * Noms anglais des variables ({{first_name}}…), utilisés par l'interface en anglais
 * et en arabe. Les deux noms marchent toujours, quelle que soit la langue.
 */
export const TEMPLATE_VARIABLE_ALIASES: Record<string, TemplateVariable> = {
  first_name: 'prenom',
  full_name: 'nom_complet',
  company: 'entreprise',
  project: 'projet',
  amount: 'montant',
  my_first_name: 'mon_prenom',
}

export type TemplateContext = {
  contactName: string
  company?: string | null
  projectTitle?: string | null
  amountMinor?: number | null
  currency?: string | null
  myFirstName?: string | null
  /** Locale Intl du montant (« fr-TN » par défaut). */
  locale?: string
}

/** Premier mot du nom (« Sarra Ben Ali » → « Sarra »). */
export function firstWord(name: string): string {
  return name.trim().replace(/\s.*$/s, '')
}

export function templateValues(ctx: TemplateContext): Record<TemplateVariable, string> {
  const amount =
    ctx.amountMinor && ctx.currency ? formatMoney(ctx.amountMinor, ctx.currency, ctx.locale) : ''
  return {
    prenom: firstWord(ctx.contactName),
    nom_complet: ctx.contactName.trim(),
    entreprise: ctx.company?.trim() ?? '',
    projet: ctx.projectTitle?.trim() ?? '',
    montant: amount,
    mon_prenom: ctx.myFirstName?.trim() ?? '',
  }
}

const isVariable = (name: string): name is TemplateVariable =>
  (TEMPLATE_VARIABLES as readonly string[]).includes(name)

function resolveVariable(name: string): TemplateVariable | null {
  if (isVariable(name)) return name
  return TEMPLATE_VARIABLE_ALIASES[name] ?? null
}

/**
 * Remplace les {{variables}}. Variable inconnue : laissée telle quelle.
 * Variable vide : supprimée, puis parenthèses vides, espaces doubles et
 * espaces avant « , » ou « . » nettoyés, ligne par ligne.
 */
export function renderTemplate(body: string, ctx: TemplateContext): string {
  const values = templateValues(ctx)
  const replaced = body.replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (match, name: string) => {
    const variable = resolveVariable(name)
    return variable ? values[variable] : match
  })
  return replaced
    .split('\n')
    .map((line) =>
      line
        .replace(/\(\s*\)/g, '')
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/ +([,.])/g, '$1')
        .trim(),
    )
    .join('\n')
}

/** Lien WhatsApp avec message prérempli, ou null si le numéro est inutilisable. */
export function whatsappMessageUrl(
  phone: string,
  defaultCountryCode: string,
  text: string,
): string | null {
  const digits = toWhatsappDigits(phone, defaultCountryCode)
  if (!digits) return null
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}

/** Lien mailto avec objet et corps. */
export function mailtoUrl(email: string, subject: string, body: string): string {
  const params = [
    subject ? `subject=${encodeURIComponent(subject)}` : null,
    body ? `body=${encodeURIComponent(body)}` : null,
  ].filter(Boolean)
  return `mailto:${email.trim()}${params.length ? `?${params.join('&')}` : ''}`
}

/** Note de l'échange enregistré : début du message, sur une ligne. */
export function messageSummary(text: string, max = 140): string {
  const oneLine = text.replace(/\s+/g, ' ').trim()
  return oneLine.length > max ? `${oneLine.slice(0, max - 1).trimEnd()}…` : oneLine
}

type Positioned = { id: string; position: number }

/**
 * Nouvelles positions après avoir monté (-1) ou descendu (+1) un élément.
 * Renumérote 0..n-1 et ne renvoie que les éléments dont la position change.
 */
export function movePositions<T extends Positioned>(
  items: T[],
  id: string,
  direction: -1 | 1,
): { id: string; position: number }[] {
  const sorted = [...items].sort((a, b) => a.position - b.position)
  const index = sorted.findIndex((x) => x.id === id)
  const target = index + direction
  if (index < 0 || target < 0 || target >= sorted.length) return []
  // Indices vérifiés juste au-dessus.
  const moved = sorted[index] as T
  const other = sorted[target] as T
  return sorted
    .map((x) => (x === moved ? other : x === other ? moved : x))
    .map((x, position) => ({ id: x.id, position, before: x.position }))
    .filter((x) => x.position !== x.before)
    .map(({ id: itemId, position }) => ({ id: itemId, position }))
}

/**
 * Insère « {{nom}} » à la position du curseur ; renvoie le texte et le nouveau curseur.
 * `name` : nom de la variable dans la langue de l'interface (« prenom », « first_name »).
 */
export function insertVariable(
  text: string,
  selectionStart: number,
  selectionEnd: number,
  name: string,
): { text: string; cursor: number } {
  const token = `{{${name}}}`
  const start = Math.max(0, Math.min(selectionStart, text.length))
  const end = Math.max(start, Math.min(selectionEnd, text.length))
  return { text: text.slice(0, start) + token + text.slice(end), cursor: start + token.length }
}

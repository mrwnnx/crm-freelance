/**
 * Montants : toujours des entiers en unités mineures (TND = millimes, 3 décimales).
 * Jamais de flottant pour stocker ou additionner.
 */
export const CURRENCY_DECIMALS = {
  TND: 3,
  EUR: 2,
  USD: 2,
  MAD: 2,
  DZD: 2,
  CAD: 2,
  GBP: 2,
  AED: 2,
  SAR: 2,
} as const

export type Currency = keyof typeof CURRENCY_DECIMALS

export const CURRENCIES = Object.keys(CURRENCY_DECIMALS) as Currency[]

const CURRENCY_SYMBOLS: Record<Currency, string> = {
  TND: 'DT',
  EUR: '€',
  USD: '$',
  MAD: 'MAD',
  DZD: 'DA',
  CAD: '$ CA',
  GBP: '£',
  AED: 'AED',
  SAR: 'SAR',
}

/** Espace insécable fine, comme Intl en fr. */
const NNBSP = '\u202f'

export function isCurrency(value: string): value is Currency {
  return Object.hasOwn(CURRENCY_DECIMALS, value)
}

export function currencyDecimals(currency: string): number {
  return isCurrency(currency) ? CURRENCY_DECIMALS[currency] : 2
}

export function currencySymbol(currency: string): string {
  return isCurrency(currency) ? CURRENCY_SYMBOLS[currency] : currency
}

/** toMinor(2400, 'TND') === 2400000 */
export function toMinor(amount: number, currency: string): number {
  return Math.round(amount * 10 ** currencyDecimals(currency))
}

/** Valeur décimale, pour l'affichage uniquement. */
export function fromMinor(minor: number, currency: string): number {
  return minor / 10 ** currencyDecimals(currency)
}

export type DecimalSeparator = ',' | '.'

/**
 * Saisie tolérante : « 2400 », « 2 400 », « 2400,5 », « 2400.5 ».
 * Avec le séparateur « . » (anglais), la virgule sépare les milliers : « 2,400.5 ».
 * Renvoie le montant en unités mineures, ou null si la saisie n'est pas un montant positif.
 * Calcul sur les chiffres (pas de flottant) ; arrondi au plus proche si trop de décimales.
 */
export function parseAmount(
  input: string,
  currency: string,
  decimalSeparator: DecimalSeparator = ',',
): number | null {
  const compact = input.replace(/[\s'’]/g, '')
  const cleaned = decimalSeparator === '.' ? compact.replace(/,/g, '') : compact.replace(',', '.')
  const match = /^(\d+)(?:\.(\d*))?$/.exec(cleaned)
  if (!match) return null
  const decimals = currencyDecimals(currency)
  const integerPart = String(match[1])
  const fraction = match[2] ?? ''
  const kept = fraction.slice(0, decimals).padEnd(decimals, '0')
  const roundUp = Number(fraction[decimals] ?? '0') >= 5 ? 1 : 0
  const minor = Number(integerPart + kept) + roundUp
  return Number.isSafeInteger(minor) ? minor : null
}

/** Valeur à mettre dans un champ de saisie (« 2400,5 », « 2400.5 »), sans séparateur de milliers. */
export function minorToInput(
  minor: number,
  currency: string,
  decimalSeparator: DecimalSeparator = ',',
): string {
  const decimals = currencyDecimals(currency)
  const factor = 10 ** decimals
  const integerPart = Math.trunc(minor / factor)
  const fraction = String(minor % factor)
    .padStart(decimals, '0')
    .replace(/0+$/, '')
  return fraction ? `${integerPart}${decimalSeparator}${fraction}` : String(integerPart)
}

/**
 * formatMoney(2400000, 'TND') === '2 400 DT' (espaces insécables fines).
 * formatMoney(2400000, 'TND', 'en-US') === '2,400 DT'.
 * Sans décimales si elles sont nulles, sinon toutes les décimales de la devise.
 */
export function formatMoney(minor: number, currency: string, intlLocale = 'fr-TN'): string {
  const decimals = currencyDecimals(currency)
  const hasFraction = minor % 10 ** decimals !== 0
  const number = new Intl.NumberFormat(intlLocale, {
    minimumFractionDigits: hasFraction ? decimals : 0,
    maximumFractionDigits: hasFraction ? decimals : 0,
  }).format(fromMinor(minor, currency))
  return `${number}${NNBSP}${currencySymbol(currency)}`
}

/** Σ montant × probabilité / 100, arrondi à l'unité mineure. */
export function weightedAmount(minor: number, probability: number): number {
  return Math.round((minor * probability) / 100)
}

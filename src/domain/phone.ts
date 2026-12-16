/** Retire espaces, tirets, points et parenthèses. Garde un éventuel « + » initial. */
export function cleanPhone(raw: string): string {
  return raw.trim().replace(/[\s\-.()\u00a0\u202f]/g, '')
}

/**
 * Numéro au format WhatsApp (chiffres seuls, avec indicatif) ou null.
 * '+216 20 123 456' → '21620123456' ; '0021620123456' → '21620123456' ;
 * '20123456' → indicatif par défaut + numéro ; '06…' (0 local) → indicatif + numéro sans le 0.
 */
export function toWhatsappDigits(raw: string, defaultCountryCode: string): string | null {
  const cleaned = cleanPhone(raw)
  let digits: string
  if (cleaned.startsWith('+')) digits = cleaned.slice(1)
  else if (cleaned.startsWith('00')) digits = cleaned.slice(2)
  else if (/^\d{8}$/.test(cleaned)) digits = defaultCountryCode + cleaned
  else if (cleaned.startsWith('0')) digits = defaultCountryCode + cleaned.slice(1)
  else digits = cleaned

  if (!/^\d{8,15}$/.test(digits)) return null
  return digits
}

/** Vrai si l'indicatif par défaut sera ajouté (8 chiffres sans indicatif). */
export function willAddCountryCode(raw: string): boolean {
  return /^\d{8}$/.test(cleanPhone(raw))
}

/** Lien wa.me, ou null si le numéro est inutilisable. */
export function whatsappUrl(raw: string, defaultCountryCode: string): string | null {
  const digits = toWhatsappDigits(raw, defaultCountryCode)
  return digits ? `https://wa.me/${digits}` : null
}

/** Lien tel: avec « + ». */
export function telUrl(raw: string, defaultCountryCode: string): string | null {
  const digits = toWhatsappDigits(raw, defaultCountryCode)
  return digits ? `tel:+${digits}` : null
}

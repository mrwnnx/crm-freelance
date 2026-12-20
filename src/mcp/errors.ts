/**
 * Erreurs renvoyées à Claude : en français, claires, sans détail technique interne.
 * Les détails restent dans les journaux du serveur (sans jeton ni données personnelles).
 */

export type ToolErrorCode =
  'not_found' | 'invalid_input' | 'too_large' | 'rate_limited' | 'unavailable' | 'forbidden'

export const TOOL_ERROR_MESSAGES: Record<ToolErrorCode, string> = {
  not_found: "Je ne trouve pas cet élément dans ton CRM. Vérifie l'identifiant.",
  invalid_input: "La demande n'est pas valide.",
  too_large: 'La réponse serait trop longue. Précise ta recherche ou utilise la pagination.',
  rate_limited: 'Trop de demandes en une minute. Attends un peu, puis réessaie.',
  unavailable: 'Ton CRM ne répond pas pour le moment. Réessaie dans un instant.',
  forbidden: "Cette action n'est pas autorisée depuis Claude.",
}

export class ToolError extends Error {
  readonly code: ToolErrorCode
  constructor(code: ToolErrorCode, message: string = TOOL_ERROR_MESSAGES[code]) {
    super(message)
    this.code = code
  }
}

/** Erreur d'accès aux données → message générique (jamais le texte de Postgres). */
export function dataError(error: unknown): ToolError {
  console.error('mcp: data error', describe(error))
  return new ToolError('unavailable')
}

/** Résumé d'erreur pour les journaux : code et message courts, sans contenu de requête. */
export function describe(error: unknown): string {
  if (error && typeof error === 'object') {
    const e = error as { code?: unknown; message?: unknown }
    return [e.code, typeof e.message === 'string' ? e.message.slice(0, 200) : '']
      .filter(Boolean)
      .join(' ')
  }
  return String(error).slice(0, 200)
}

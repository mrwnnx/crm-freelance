/**
 * « Aujourd'hui » pour le serveur MCP. Le serveur tourne en UTC et ne connaît pas le fuseau
 * de la personne : on prend celui que Claude indique, sinon Africa/Tunis (participants de la
 * masterclass). Les fonctions de `src/domain/` lisent l'heure locale du processus : on les
 * exécute donc dans le bon fuseau avec `inTimeZone`.
 */

export const DEFAULT_TIME_ZONE = 'Africa/Tunis'

export function isTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value })
    return true
  } catch {
    return false
  }
}

/** Date YYYY-MM-DD dans le fuseau donné. */
export function todayIn(timeZone: string, now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
}

/**
 * Exécute `fn` (synchrone) avec le fuseau du processus réglé sur `timeZone`, puis le remet.
 * Synchrone exprès : aucun autre appel ne peut s'intercaler pendant le calcul.
 */
export function inTimeZone<T>(timeZone: string, fn: () => T): T {
  const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env
  if (!env) return fn()
  const previous = env.TZ
  env.TZ = timeZone
  try {
    return fn()
  } finally {
    if (previous === undefined) delete env.TZ
    else env.TZ = previous
  }
}

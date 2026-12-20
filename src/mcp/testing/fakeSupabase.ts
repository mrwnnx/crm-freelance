/**
 * Faux client Supabase pour les tests unitaires du serveur MCP : tables en mémoire et
 * « RLS » simulée (chaque client ne voit que les lignes de son `user_id`).
 * L'isolation réelle est vérifiée contre une vraie base dans tests/integration.
 */
import type { Activity, Contact, Opportunity, Profile, Stage } from '../../types/database.js'
import type { Db } from '../repo.js'

export type Tables = {
  profiles: Profile[]
  stages: Stage[]
  contacts: Contact[]
  opportunities: Opportunity[]
  activities: Activity[]
}

export type FakeOptions = {
  /** Réponse de mcp_begin (défaut : 'ok'). */
  begin?: string | { code: string; message: string }
  /** Erreur renvoyée par toutes les lectures. */
  readError?: { code: string; message: string }
}

type Row = Record<string, unknown>

class Query implements PromiseLike<{ data: unknown; error: unknown }> {
  private filters: [string, unknown][] = []
  private orderBy: { column: string; ascending: boolean } | null = null
  private max = Infinity
  private single = false

  constructor(
    private rows: Row[],
    private error: unknown,
  ) {}

  select() {
    return this
  }
  eq(column: string, value: unknown) {
    this.filters.push([column, value])
    return this
  }
  order(column: string, options?: { ascending?: boolean }) {
    this.orderBy = { column, ascending: options?.ascending ?? true }
    return this
  }
  limit(n: number) {
    this.max = n
    return this
  }
  maybeSingle() {
    this.single = true
    return this
  }

  then<A, B>(
    resolve?: ((v: { data: unknown; error: unknown }) => A | PromiseLike<A>) | null,
    reject?: ((e: unknown) => B | PromiseLike<B>) | null,
  ): PromiseLike<A | B> {
    return Promise.resolve(this.result()).then(resolve, reject)
  }

  private result() {
    if (this.error) return { data: null, error: this.error }
    let rows = this.rows.filter((r) => this.filters.every(([c, v]) => r[c] === v))
    if (this.orderBy) {
      const { column, ascending } = this.orderBy
      rows = [...rows].sort((a, b) => {
        const cmp = String(a[column]).localeCompare(String(b[column]))
        return ascending ? cmp : -cmp
      })
    }
    rows = rows.slice(0, this.max).map((r) => structuredClone(r))
    return { data: this.single ? (rows[0] ?? null) : rows, error: null }
  }
}

export function fakeSupabase(tables: Tables, userId: string, options: FakeOptions = {}): Db {
  const fake = {
    from(table: keyof Tables) {
      const own = (tables[table] as unknown as Row[]).filter((r) =>
        table === 'profiles' ? r.id === userId : r.user_id === userId,
      )
      return new Query(own, options.readError ?? null)
    },
    rpc(name: string) {
      if (name !== 'mcp_begin') throw new Error(`rpc ${name} not faked`)
      const begin = options.begin ?? 'ok'
      return Promise.resolve(
        typeof begin === 'string' ? { data: begin, error: null } : { data: null, error: begin },
      )
    },
  }
  return fake as unknown as Db
}

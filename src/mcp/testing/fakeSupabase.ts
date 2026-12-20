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
  /** Erreur renvoyée par toutes les écritures (ex. limite du jour). */
  writeError?: { code: string; message: string }
}

type Row = Record<string, unknown>

class Query implements PromiseLike<{ data: unknown; error: unknown }> {
  private filters: [string, unknown][] = []
  private orderBy: { column: string; ascending: boolean } | null = null
  private max = Infinity
  private one = false
  private write: { kind: 'insert'; row: Row } | { kind: 'update'; patch: Row } | null = null

  constructor(
    private rows: Row[],
    private error: unknown,
    private onWrite: (
      q: { kind: 'insert'; row: Row } | { kind: 'update'; target: Row; patch: Row },
    ) => Row | null = () => null,
    private writeError: unknown = null,
  ) {}

  insert(row: Row) {
    this.write = { kind: 'insert', row }
    return this
  }
  update(patch: Row) {
    this.write = { kind: 'update', patch }
    return this
  }
  single() {
    this.one = true
    return this
  }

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
    this.one = true
    return this
  }

  then<A, B>(
    resolve?: ((v: { data: unknown; error: unknown }) => A | PromiseLike<A>) | null,
    reject?: ((e: unknown) => B | PromiseLike<B>) | null,
  ): PromiseLike<A | B> {
    return Promise.resolve(this.result()).then(resolve, reject)
  }

  private result() {
    if (this.write) {
      if (this.writeError) return { data: null, error: this.writeError }
      if (this.write.kind === 'insert') {
        const row = this.onWrite({ kind: 'insert', row: this.write.row })
        return { data: row ? structuredClone(row) : null, error: null }
      }
      const targets = this.rows.filter((r) => this.filters.every(([c, v]) => r[c] === v))
      for (const target of targets)
        this.onWrite({ kind: 'update', target, patch: this.write.patch })
      return { data: null, error: null }
    }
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
    return { data: this.one ? (rows[0] ?? null) : rows, error: null }
  }
}

export function fakeSupabase(tables: Tables, userId: string, options: FakeOptions = {}): Db {
  let seq = 0
  const fake = {
    from(table: keyof Tables) {
      const all = tables[table] as unknown as Row[]
      const own = all.filter((r) => (table === 'profiles' ? r.id === userId : r.user_id === userId))
      return new Query(
        own,
        options.readError ?? null,
        (w) => {
          if (w.kind === 'update') {
            Object.assign(w.target, w.patch)
            return w.target
          }
          const row = {
            id: `90000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`,
            user_id: userId,
            created_at: '2026-12-20T10:00:00.000Z',
            updated_at: '2026-12-20T10:00:00.000Z',
            occurred_at: '2026-12-20T10:00:00.000Z',
            auto: false,
            ...w.row,
          }
          all.push(row)
          return row
        },
        options.writeError ?? null,
      )
    },
    rpc(name: string, args: Record<string, unknown>) {
      if (name === 'mcp_move_opportunity') {
        if (options.writeError) return Promise.resolve({ data: null, error: options.writeError })
        const opp = (tables.opportunities as unknown as Row[]).find(
          (o) => o.id === args.p_opportunity_id && o.user_id === userId,
        )
        const stage = tables.stages.find((x) => x.id === args.p_stage_id && x.user_id === userId)
        if (!opp || !stage) {
          return Promise.resolve({
            data: null,
            error: { code: 'P0001', message: 'opportunity_not_found' },
          })
        }
        Object.assign(opp, {
          stage_id: stage.id,
          probability:
            stage.kind === 'won' ? 100 : stage.kind === 'lost' ? 0 : stage.default_probability,
          won_at: stage.kind === 'won' ? '2026-12-20T10:00:00.000Z' : null,
          lost_at: stage.kind === 'lost' ? '2026-12-20T10:00:00.000Z' : null,
          lost_reason: stage.kind === 'lost' ? args.p_lost_reason : null,
        })
        return Promise.resolve({ data: structuredClone(opp), error: null })
      }
      if (name !== 'mcp_begin') throw new Error(`rpc ${name} not faked`)
      const begin = options.begin ?? 'ok'
      return Promise.resolve(
        typeof begin === 'string' ? { data: begin, error: null } : { data: null, error: begin },
      )
    },
  }
  return fake as unknown as Db
}

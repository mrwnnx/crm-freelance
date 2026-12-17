/**
 * Étapes du pipeline personnalisables (docs/SPEC_V2.md §3.4).
 * Les étapes ouvertes se réordonnent librement ; Gagné et Perdu restent à la fin.
 */
import type { StageKind } from '@/types/database'

type StageLike = { id: string; kind: StageKind; position: number }

const byPosition = <T extends StageLike>(stages: T[]) =>
  [...stages].sort((a, b) => a.position - b.position)

/** Ordre complet (ids) pour reorder_stages : ouvertes d'abord, puis Gagné, puis Perdu. */
export function orderedStageIds(stages: StageLike[]): string[] {
  const sorted = byPosition(stages)
  const open = sorted.filter((s) => s.kind === 'open')
  const won = sorted.filter((s) => s.kind === 'won')
  const lost = sorted.filter((s) => s.kind === 'lost')
  return [...open, ...won, ...lost].map((s) => s.id)
}

/** Monte (-1) ou descend (+1) une étape ouverte parmi les étapes ouvertes ; null si impossible. */
export function moveStageIds(stages: StageLike[], id: string, direction: -1 | 1): string[] | null {
  const ids = orderedStageIds(stages)
  const openCount = stages.filter((s) => s.kind === 'open').length
  const index = ids.indexOf(id)
  const target = index + direction
  if (index < 0 || index >= openCount || target < 0 || target >= openCount) return null
  const next = [...ids]
  next[index] = ids[target] as string
  next[target] = id
  return next
}

/** Position d'une nouvelle étape ouverte : juste après la dernière étape ouverte. */
export function newStagePosition(stages: StageLike[]): number {
  return stages.filter((s) => s.kind === 'open').length
}

export type StageDeletion =
  { ok: true } | { ok: false; reason: 'fixed' | 'lastOpen' | 'notEmpty'; count?: number }

/** Supprimable seulement si ouverte, vide et pas la dernière étape ouverte. */
export function canDeleteStage(
  stages: StageLike[],
  id: string,
  opportunities: { stage_id: string }[],
): StageDeletion {
  const stage = stages.find((s) => s.id === id)
  if (!stage || stage.kind !== 'open') return { ok: false, reason: 'fixed' }
  if (stages.filter((s) => s.kind === 'open').length <= 1) return { ok: false, reason: 'lastOpen' }
  const count = opportunities.filter((o) => o.stage_id === id).length
  return count > 0 ? { ok: false, reason: 'notEmpty', count } : { ok: true }
}

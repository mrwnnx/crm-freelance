import { canDeleteStage, moveStageIds, newStagePosition, orderedStageIds } from './stages.js'

const stages = [
  { id: 'lost', kind: 'lost' as const, position: 5 },
  { id: 'a', kind: 'open' as const, position: 0 },
  { id: 'won', kind: 'won' as const, position: 3 },
  { id: 'b', kind: 'open' as const, position: 1 },
  { id: 'c', kind: 'open' as const, position: 2 },
]

describe('stages', () => {
  it('orders open stages first, then Gagné and Perdu', () => {
    expect(orderedStageIds(stages)).toEqual(['a', 'b', 'c', 'won', 'lost'])
    expect(orderedStageIds([...stages, { id: 'new', kind: 'open', position: 3 }])).toEqual([
      'a',
      'b',
      'c',
      'new',
      'won',
      'lost',
    ])
  })

  it('moves an open stage among open stages only', () => {
    expect(moveStageIds(stages, 'b', -1)).toEqual(['b', 'a', 'c', 'won', 'lost'])
    expect(moveStageIds(stages, 'b', 1)).toEqual(['a', 'c', 'b', 'won', 'lost'])
    expect(moveStageIds(stages, 'a', -1)).toBeNull()
    expect(moveStageIds(stages, 'c', 1)).toBeNull()
    expect(moveStageIds(stages, 'won', -1)).toBeNull()
    expect(moveStageIds(stages, 'nope', 1)).toBeNull()
  })

  it('places a new stage after the open ones', () => {
    expect(newStagePosition(stages)).toBe(3)
  })

  it('deletes only empty open stages, keeping at least one', () => {
    const opps = [{ stage_id: 'b' }, { stage_id: 'b' }]
    expect(canDeleteStage(stages, 'a', opps)).toEqual({ ok: true })
    expect(canDeleteStage(stages, 'b', opps)).toEqual({ ok: false, reason: 'notEmpty', count: 2 })
    expect(canDeleteStage(stages, 'won', opps)).toEqual({ ok: false, reason: 'fixed' })
    expect(canDeleteStage(stages, 'nope', opps)).toEqual({ ok: false, reason: 'fixed' })
    expect(
      canDeleteStage(
        stages.filter((s) => s.kind !== 'open' || s.id === 'a'),
        'a',
        [],
      ),
    ).toEqual({ ok: false, reason: 'lastOpen' })
  })
})

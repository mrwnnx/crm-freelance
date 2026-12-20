import { describe, expect, it } from 'vitest'

import { countOverdue, groupFollowUps, openFollowUps, pipelineSummary } from './today.js'

const today = '2026-12-16'
const stages = [
  { id: 'b', kind: 'open' as const, position: 1 },
  { id: 'a', kind: 'open' as const, position: 0 },
  { id: 'won', kind: 'won' as const, position: 4 },
  { id: 'lost', kind: 'lost' as const, position: 5 },
]

const item = (stage_id: string, next_action_date: string | null, extra = {}) => ({
  stage_id,
  next_action_date,
  amount_minor: 1_000_000,
  currency: 'TND',
  probability: 50,
  ...extra,
})

describe('openFollowUps / groupFollowUps', () => {
  const items = [
    item('a', '2026-12-15'),
    item('a', '2026-12-10'),
    item('b', today),
    item('b', '2026-12-20'),
    item('a', '2027-01-30'),
    item('a', null),
    item('won', '2026-12-01'),
    item('lost', null),
  ]

  it('keeps open stages with a date, oldest first', () => {
    expect(openFollowUps(items, stages).map((i) => i.next_action_date)).toEqual([
      '2026-12-10',
      '2026-12-15',
      today,
      '2026-12-20',
      '2027-01-30',
    ])
  })

  it('keeps lost deals to recontact, never won ones', () => {
    const list = [item('lost', '2027-06-16'), item('won', '2027-06-16')]
    expect(openFollowUps(list, stages)).toEqual([list[0]])
  })

  it('groups overdue, today and this week', () => {
    const groups = groupFollowUps(items, stages, today)
    expect(groups.overdue.map((i) => i.next_action_date)).toEqual(['2026-12-10', '2026-12-15'])
    expect(groups.today).toHaveLength(1)
    expect(groups.upcoming.map((i) => i.next_action_date)).toEqual(['2026-12-20'])
    expect(countOverdue(items, stages, today)).toBe(2)
  })
})

describe('pipelineSummary', () => {
  it('sums open stages in the default currency and weights by probability', () => {
    const summary = pipelineSummary(
      stages,
      [
        item('a', null),
        item('a', null, { amount_minor: 2_000_000, probability: 10 }),
        item('b', null, { currency: 'EUR', amount_minor: 99 }),
        item('won', null),
      ],
      'TND',
    )
    expect(summary.stages.map((s) => [s.stage.id, s.count, s.total])).toEqual([
      ['a', 2, 3_000_000],
      ['b', 1, 0],
    ])
    expect(summary.weighted).toBe(500_000 + 200_000)
  })
})

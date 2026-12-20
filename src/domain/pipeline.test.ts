import { describe, expect, it } from 'vitest'

import {
  buildColumns,
  isRecentlyClosed,
  matchesPipelineSearch,
  openSummary,
  totalInCurrency,
  type PipelineItem,
} from './pipeline.js'

const now = new Date('2026-12-16T12:00:00Z')
const daysAgo = (n: number) => new Date(now.getTime() - n * 86_400_000).toISOString()

const stages = [
  { id: 'won', kind: 'won' as const, position: 4 },
  { id: 'a', kind: 'open' as const, position: 0 },
  { id: 'b', kind: 'open' as const, position: 1 },
  { id: 'lost', kind: 'lost' as const, position: 5 },
]

function item(partial: Partial<PipelineItem>): PipelineItem {
  return {
    id: Math.random().toString(36),
    stage_id: 'a',
    title: 'Site vitrine',
    amount_minor: 1_000_000,
    currency: 'TND',
    won_at: null,
    lost_at: null,
    contact: { name: 'Sarra Ben Ali', company: 'Atelier Lina' },
    ...partial,
  }
}

describe('isRecentlyClosed', () => {
  it('keeps open items and items closed within the window', () => {
    expect(isRecentlyClosed(item({}), now)).toBe(true)
    expect(isRecentlyClosed(item({ won_at: daysAgo(30) }), now)).toBe(true)
    expect(isRecentlyClosed(item({ lost_at: daysAgo(31) }), now)).toBe(false)
    expect(isRecentlyClosed(item({ won_at: daysAgo(5) }), now, 3)).toBe(false)
  })
})

describe('matchesPipelineSearch', () => {
  it('matches title, contact name or company, ignoring accents', () => {
    const i = item({ title: 'Identité Dar El Jeld' })
    expect(matchesPipelineSearch(i, '')).toBe(true)
    expect(matchesPipelineSearch(i, 'identite')).toBe(true)
    expect(matchesPipelineSearch(i, 'sarra')).toBe(true)
    expect(matchesPipelineSearch(i, 'lina')).toBe(true)
    expect(matchesPipelineSearch(i, 'zzz')).toBe(false)
    expect(matchesPipelineSearch(item({ contact: null }), 'sarra')).toBe(false)
  })
})

describe('totalInCurrency', () => {
  it('sums only the given currency', () => {
    expect(
      totalInCurrency(
        [item({ amount_minor: 2_400_000 }), item({ amount_minor: 500, currency: 'EUR' })],
        'TND',
      ),
    ).toBe(2_400_000)
  })
})

describe('buildColumns', () => {
  const items = [
    item({ stage_id: 'a', amount_minor: 1_000_000 }),
    item({ stage_id: 'a', amount_minor: 500_000, title: 'Logo' }),
    item({ stage_id: 'b', amount_minor: 300_000 }),
    item({ stage_id: 'won', won_at: daysAgo(2), amount_minor: 2_000_000 }),
    item({ stage_id: 'won', won_at: daysAgo(60), amount_minor: 4_000_000 }),
  ]

  it('orders columns by position with totals', () => {
    const cols = buildColumns(stages, items, { currency: 'TND', now })
    expect(cols.map((c) => c.stage.id)).toEqual(['a', 'b', 'won', 'lost'])
    expect(cols[0]?.total).toBe(1_500_000)
    expect(cols[2]?.items).toHaveLength(1)
  })

  it('shows every closed item when asked and filters by search', () => {
    const all = buildColumns(stages, items, { currency: 'TND', showAllClosed: true })
    expect(all[2]?.items).toHaveLength(2)
    const searched = buildColumns(stages, items, { currency: 'TND', query: 'logo', now })
    expect(searched[0]?.items).toHaveLength(1)
    expect(searched[1]?.items).toHaveLength(0)
  })
})

describe('openSummary', () => {
  it('counts open items and totals them', () => {
    const items = [
      item({ stage_id: 'a', amount_minor: 1_000 }),
      item({ stage_id: 'b', amount_minor: 2_000 }),
      item({ stage_id: 'won', amount_minor: 5_000 }),
    ]
    expect(openSummary(stages, items, 'TND')).toEqual({ count: 2, total: 3_000 })
  })
})

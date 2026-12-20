import {
  averageDeal,
  dashboardStats,
  localDate,
  periodRange,
  wonInRange,
  DASHBOARD_PERIODS,
} from './dashboard.js'

const stages = [
  { id: 'open', kind: 'open' as const, position: 0 },
  { id: 'won', kind: 'won' as const, position: 1 },
  { id: 'lost', kind: 'lost' as const, position: 2 },
]
const at = (date: string) => `${date}T12:00:00.000Z`
const opp = (patch: Partial<Parameters<typeof dashboardStats>[0]['opportunities'][number]>) => ({
  contact_id: 'c1',
  stage_id: 'open',
  amount_minor: 1_000_000,
  currency: 'TND',
  probability: 50,
  won_at: null,
  lost_at: null,
  next_action_date: null,
  ...patch,
})

describe('periodRange', () => {
  it('computes each period', () => {
    expect(DASHBOARD_PERIODS).toHaveLength(4)
    expect(periodRange('month', '2026-12-17')).toEqual({ start: '2026-12-01', end: '2026-12-17' })
    expect(periodRange('previousMonth', '2026-03-17')).toEqual({
      start: '2026-02-01',
      end: '2026-02-28',
    })
    expect(periodRange('previousMonth', '2026-01-05')).toEqual({
      start: '2025-12-01',
      end: '2025-12-31',
    })
    expect(periodRange('quarter', '2026-02-10')).toEqual({ start: '2025-12-01', end: '2026-02-10' })
    expect(periodRange('year', '2026-12-17')).toEqual({ start: '2026-01-01', end: '2026-12-17' })
  })
})

describe('localDate', () => {
  it('turns a timestamp into a local date', () => {
    expect(localDate(at('2026-12-10'))).toBe('2026-12-10')
  })
})

describe('wonInRange / averageDeal', () => {
  const range = { start: '2026-12-01', end: '2026-12-31' }
  it('sums the wins of the range in the currency', () => {
    const list = [
      opp({ stage_id: 'won', won_at: at('2026-12-05'), amount_minor: 2_000_000 }),
      opp({ stage_id: 'won', won_at: at('2026-11-30') }),
      opp({ stage_id: 'won', won_at: at('2026-12-06'), currency: 'EUR' }),
      opp({}),
    ]
    expect(wonInRange(list, range, 'TND')).toBe(2_000_000)
  })

  it('averages recent wins, else open deals, else nothing', () => {
    const wins = [
      opp({ stage_id: 'won', won_at: at('2026-08-01'), amount_minor: 1_000_000 }),
      opp({ stage_id: 'won', won_at: at('2026-12-01'), amount_minor: 2_000_001 }),
      opp({ stage_id: 'won', won_at: at('2026-01-01'), amount_minor: 9_000_000 }),
      opp({ amount_minor: 5_000_000 }),
    ]
    expect(averageDeal(wins, stages, '2026-12-17', 'TND')).toBe(1_500_001)
    const openOnly = [opp({ amount_minor: 4_000_000 }), opp({ amount_minor: 0 })]
    expect(averageDeal(openOnly, stages, '2026-12-17', 'TND')).toBe(4_000_000)
    expect(averageDeal([], stages, '2026-12-17', 'TND')).toBeNull()
  })
})

describe('dashboardStats', () => {
  const range = { start: '2026-12-01', end: '2026-12-17' }
  const contacts = [
    { id: 'c1', source: 'instagram' as const, created_at: at('2026-12-02') },
    { id: 'c2', source: 'linkedin' as const, created_at: at('2026-12-03') },
    { id: 'c3', source: 'linkedin' as const, created_at: at('2026-10-01') },
    { id: 'c4', source: 'autre' as const, created_at: at('2026-12-04') },
    { id: 'c5', source: 'facebook' as const, created_at: at('2026-12-04') },
    { id: 'c6', source: 'facebook' as const, created_at: at('2026-12-05') },
  ]
  const opportunities = [
    opp({ contact_id: 'c1', stage_id: 'won', won_at: at('2026-12-05'), amount_minor: 2_400_000 }),
    opp({ contact_id: 'c3', stage_id: 'won', won_at: at('2026-12-06'), amount_minor: 3_000_000 }),
    opp({ contact_id: 'c2', stage_id: 'won', won_at: at('2026-11-06') }),
    opp({ contact_id: 'c2', stage_id: 'lost', lost_at: at('2026-12-07') }),
    opp({ contact_id: 'c2', stage_id: 'lost', lost_at: at('2026-11-07') }),
    opp({
      contact_id: 'c4',
      amount_minor: 1_000_000,
      probability: 25,
      next_action_date: '2026-12-10',
    }),
    opp({ contact_id: 'c4', amount_minor: 2_000_000, probability: 50 }),
    opp({ contact_id: 'c4', currency: 'EUR' }),
    opp({ contact_id: 'c4', currency: 'EUR', stage_id: 'won', won_at: at('2026-12-08') }),
    opp({ contact_id: 'c4', currency: 'USD', stage_id: 'lost', lost_at: at('2026-12-08') }),
    opp({ contact_id: 'c4', currency: 'USD', stage_id: 'lost', lost_at: at('2026-01-08') }),
    opp({ contact_id: 'ghost', stage_id: 'won', won_at: at('2026-12-09'), amount_minor: 1 }),
  ]

  it('computes the KPIs in the default currency', () => {
    const stats = dashboardStats({
      opportunities,
      contacts,
      stages,
      currency: 'TND',
      range,
      today: '2026-12-17',
    })
    expect(stats).toMatchObject({
      signedMinor: 5_400_001,
      signedCount: 3,
      pipelineWeightedMinor: 1_250_000,
      pipelineGrossMinor: 3_000_000,
      wonCount: 4,
      lostCount: 2,
      conversion: 4 / 6,
      overdue: 1,
    })
    expect(stats.excluded).toEqual([
      { currency: 'EUR', count: 2 },
      { currency: 'USD', count: 1 },
    ])
    expect(stats.sources).toEqual([
      { source: 'linkedin', contacts: 1, clients: 1, signedMinor: 3_000_000 },
      { source: 'instagram', contacts: 1, clients: 1, signedMinor: 2_400_000 },
      { source: 'facebook', contacts: 2, clients: 0, signedMinor: 0 },
      { source: 'autre', contacts: 1, clients: 1, signedMinor: 0 },
    ])
  })

  it('has no conversion without closed deals', () => {
    const stats = dashboardStats({
      opportunities: [opp({})],
      contacts: [],
      stages,
      currency: 'TND',
      range,
      today: '2026-12-17',
    })
    expect(stats.conversion).toBeNull()
    expect(stats.sources).toEqual([])
  })
})

import { goalProgress } from './goals.js'

const base = {
  goalMinor: 6_000_000,
  chargesMinor: 2_000_000,
  workingDays: 20,
  wonMinor: 1_000_000,
  averageDealMinor: 1_500_000,
}

describe('goalProgress', () => {
  it('returns null without a goal', () => {
    expect(goalProgress({ ...base, goalMinor: null })).toBeNull()
    expect(goalProgress({ ...base, goalMinor: 0 })).toBeNull()
  })

  it('is in warning under the charges', () => {
    expect(goalProgress(base)).toEqual({
      goal: 6_000_000,
      charges: 2_000_000,
      won: 1_000_000,
      ratio: 1 / 6,
      scaleMax: 6_000_000,
      barPercent: 16.7,
      chargesPercent: 33.3,
      goalPercent: 100,
      remaining: 5_000_000,
      dealsRemaining: 4,
      minTjm: 100_000,
      goalTjm: 300_000,
      tone: 'warning',
    })
  })

  it('is info between charges and goal, success once reached', () => {
    expect(goalProgress({ ...base, wonMinor: 3_000_000 })?.tone).toBe('info')
    const done = goalProgress({ ...base, wonMinor: 7_500_000 })
    expect(done).toMatchObject({ tone: 'success', remaining: 0, barPercent: 100, ratio: 1.25 })
    expect(done?.dealsRemaining).toBe(0)
  })

  it('scales on the charges when they exceed the goal', () => {
    const p = goalProgress({ ...base, goalMinor: 1_000_000, wonMinor: 500_000 })
    expect(p).toMatchObject({ scaleMax: 2_000_000, goalPercent: 50, chargesPercent: 100 })
  })

  it('works without charges nor average deal', () => {
    const p = goalProgress({
      ...base,
      chargesMinor: null,
      averageDealMinor: null,
      workingDays: 0,
    })
    expect(p).toMatchObject({
      charges: null,
      chargesPercent: null,
      minTjm: null,
      dealsRemaining: null,
      goalTjm: 6_000_000,
      tone: 'info',
    })
    expect(goalProgress({ ...base, chargesMinor: 0, averageDealMinor: 0 })).toMatchObject({
      charges: null,
      dealsRemaining: null,
    })
  })
})

import {
  applyStageMove,
  clampProbability,
  initialProbability,
  manualProbability,
  resetProbability,
} from './probability.js'

const prospect = { kind: 'open' as const, default_probability: 10 }
const quote = { kind: 'open' as const, default_probability: 50 }
const won = { kind: 'won' as const, default_probability: 100 }
const lost = { kind: 'lost' as const, default_probability: 0 }

const opp = {
  probability: 10,
  probability_overridden: false,
  next_action_date: '2026-12-20',
  next_action_note: 'Relancer',
}

describe('probability', () => {
  it('starts from the stage value', () => {
    expect(initialProbability(quote)).toEqual({ probability: 50, probability_overridden: false })
    expect(resetProbability(prospect)).toEqual({ probability: 10, probability_overridden: false })
  })

  it('marks manual edits', () => {
    expect(manualProbability(42.4)).toEqual({ probability: 42, probability_overridden: true })
    expect(clampProbability(150)).toBe(100)
    expect(clampProbability(-3)).toBe(0)
    expect(clampProbability(Number.NaN)).toBe(0)
  })

  it('follows the stage when not overridden', () => {
    expect(applyStageMove(opp, prospect, quote).probability).toBe(50)
  })

  it('keeps a manual value between open stages', () => {
    const manual = { ...opp, probability: 33, probability_overridden: true }
    const moved = applyStageMove(manual, prospect, quote)
    expect(moved.probability).toBe(33)
    expect(moved.probability_overridden).toBe(true)
  })

  it('forces 100 / 0 and clears the follow-up when closed', () => {
    const w = applyStageMove({ ...opp, probability_overridden: true }, quote, won)
    expect(w).toMatchObject({
      probability: 100,
      probability_overridden: false,
      next_action_date: null,
      next_action_note: null,
    })
    expect(applyStageMove(opp, quote, lost).probability).toBe(0)
  })

  it('reopens with the stage value', () => {
    const reopened = applyStageMove({ ...opp, probability: 100 }, won, quote)
    expect(reopened.probability).toBe(50)
    expect(reopened.probability_overridden).toBe(false)
  })
})

import { followUpBadge, followUpSentence } from './followUpLabel'

const today = '2026-12-16'

describe('followUpBadge', () => {
  it('labels each bucket', () => {
    expect(followUpBadge({ next_action_date: null }, today)).toEqual({
      label: 'Pas de relance',
      tone: 'neutral',
    })
    expect(followUpBadge({ next_action_date: '2026-12-13' }, today)).toEqual({
      label: 'En retard · 3 j',
      tone: 'danger',
    })
    expect(followUpBadge({ next_action_date: today }, today).tone).toBe('warning')
    expect(followUpBadge({ next_action_date: '2026-12-17' }, today).label).toBe('Jeu. 17 déc.')
  })
})

describe('followUpSentence', () => {
  it('describes open opportunities', () => {
    expect(
      followUpSentence(
        { next_action_date: '2026-12-13', next_action_note: 'Rappeler pour le devis' },
        'open',
        today,
      ),
    ).toEqual({ text: 'Relance en retard de 3 jours · Rappeler pour le devis', tone: 'danger' })
    expect(followUpSentence({ next_action_date: '2026-12-15' }, 'open', today)?.text).toBe(
      'Relance en retard d’1 jour',
    )
    expect(followUpSentence({ next_action_date: today }, 'open', today)?.tone).toBe('warning')
    expect(followUpSentence({ next_action_date: '2026-12-18' }, 'open', today)?.text).toBe(
      'Relance le Ven. 18 déc.',
    )
    expect(followUpSentence({ next_action_date: null }, 'open', today)).toBeNull()
  })

  it('describes closed opportunities', () => {
    expect(
      followUpSentence(
        { next_action_date: null, won_at: new Date(2026, 10, 28, 12).toISOString() },
        'won',
        today,
      )?.text,
    ).toBe('Gagnée le 28 nov.')
    expect(
      followUpSentence(
        { next_action_date: null, lost_at: new Date(2026, 10, 2, 12).toISOString() },
        'lost',
        today,
      )?.text,
    ).toBe('Perdue le 2 nov.')
  })
})

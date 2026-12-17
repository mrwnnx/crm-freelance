import sql from '../../supabase/migrations/0002_v2.sql?raw'
import initSql from '../../supabase/migrations/0001_init.sql?raw'
import { en } from '@/i18n/en'
import { fr } from '@/i18n/fr'

import { localizeStages, localizeTemplates, TEMPLATE_CHANNELS } from './defaultContent'

const from = fr.defaults
const to = en.defaults

describe('textes par défaut', () => {
  it('match the French content created by the database', () => {
    for (const name of Object.values(from.stages)) expect(initSql).toContain(`'${name}'`)
    for (const tpl of Object.values(from.templates)) {
      expect(sql).toContain(`'${tpl.name}'`)
      expect(sql).toContain(`'${tpl.body}'`)
      if ('subject' in tpl) expect(sql).toContain(`'${tpl.subject}'`)
    }
  })
})

describe('localizeStages', () => {
  it('renames only the stages still named by default', () => {
    const stages = [
      { id: 'a', name: 'Prospect' },
      { id: 'b', name: 'Premier échange' },
      { id: 'c', name: 'Mon étape' },
      { id: 'd', name: 'Gagné' },
    ]
    expect(localizeStages(stages, from, to)).toEqual([
      { id: 'b', name: to.stages.firstContact },
      { id: 'd', name: to.stages.won },
    ])
  })
})

describe('localizeTemplates', () => {
  const row = (id: string, key: keyof typeof from.templates) => {
    const tpl = from.templates[key]
    return {
      id,
      channel: TEMPLATE_CHANNELS[key],
      name: tpl.name,
      subject: 'subject' in tpl ? tpl.subject : null,
      body: tpl.body,
    }
  }

  it('rewrites untouched templates in the new language', () => {
    expect(localizeTemplates([row('1', 'emailAfterQuote')], from, to)).toEqual([
      {
        id: '1',
        name: to.templates.emailAfterQuote.name,
        subject: to.templates.emailAfterQuote.subject,
        body: to.templates.emailAfterQuote.body,
      },
    ])
    expect(localizeTemplates([row('2', 'whatsappClosing')], from, to)[0]?.subject).toBeNull()
  })

  it('keeps templates the user changed', () => {
    const edited = { ...row('1', 'whatsappAfterQuote'), body: 'Mon texte {{prenom}}' }
    const otherChannel = { ...row('2', 'whatsappSilence'), channel: 'email' }
    expect(localizeTemplates([edited, otherChannel], from, to)).toEqual([])
  })

  it('does nothing when the language does not change', () => {
    expect(localizeTemplates([row('1', 'emailSilence')], from, from)).toEqual([])
    expect(localizeStages([{ id: 'a', name: 'Perdu' }], from, from)).toEqual([])
  })
})

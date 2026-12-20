import { en } from '@/i18n/en'
import { fr } from '@/i18n/fr'

import { localizeDefaults } from './localizeDefaults.js'

const tpl = fr.defaults.templates

describe('localizeDefaults', () => {
  it('translates the untouched default stages and templates', () => {
    const changes = localizeDefaults({
      stages: [
        { id: 's1', name: 'Prospect', kind: 'open' },
        { id: 's2', name: 'Premier échange', kind: 'open' },
        { id: 's5', name: 'Gagné', kind: 'won' },
      ],
      templates: [
        { id: 't1', channel: 'whatsapp', ...tpl.quoteWhatsapp },
        { id: 't2', channel: 'email', ...tpl.silenceEmail },
      ],
      from: fr.defaults,
      to: en.defaults,
    })
    // « Prospect » est identique en anglais : rien à écrire.
    expect(changes.stages).toEqual([
      { id: 's2', name: 'First call' },
      { id: 's5', name: 'Won' },
    ])
    expect(changes.templates).toEqual([
      { id: 't1', ...en.defaults.templates.quoteWhatsapp },
      { id: 't2', ...en.defaults.templates.silenceEmail },
    ])
  })

  it('leaves anything the user changed', () => {
    const changes = localizeDefaults({
      stages: [
        { id: 's1', name: 'Premier appel', kind: 'open' },
        // Même nom qu'une étape par défaut, mais pas le même type.
        { id: 's2', name: 'Gagné', kind: 'open' },
      ],
      templates: [
        { id: 't1', channel: 'whatsapp', ...tpl.quoteWhatsapp, body: 'Mon texte à moi' },
        { id: 't2', channel: 'email', ...tpl.quoteEmail, subject: 'Autre objet' },
        // Texte WhatsApp copié dans un modèle email.
        { id: 't3', channel: 'email', ...tpl.closingWhatsapp },
      ],
      from: fr.defaults,
      to: en.defaults,
    })
    expect(changes).toEqual({ stages: [], templates: [] })
  })
})

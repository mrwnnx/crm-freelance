/**
 * Étapes et modèles de messages créés par la base en français à l'inscription.
 * Au premier choix de langue, ceux qui n'ont jamais été modifiés passent dans la langue
 * choisie. Fonctions pures : ni les contacts, ni les notes, ni les projets ne sont touchés.
 */
import type { MessageTemplate, Stage, StageKind, TemplateChannel } from '@/types/database'

export type DefaultStageKey =
  'prospect' | 'firstContact' | 'quoteSent' | 'negotiation' | 'won' | 'lost'
export type DefaultTemplateKey =
  | 'quoteWhatsapp'
  | 'silenceWhatsapp'
  | 'closingWhatsapp'
  | 'firstContactWhatsapp'
  | 'quoteEmail'
  | 'silenceEmail'

export type DefaultTemplateText = { name: string; subject: string | null; body: string }

/** Textes par défaut d'une langue (`texts.defaults`). */
export type DefaultTexts = {
  stages: Readonly<Record<DefaultStageKey, string>>
  templates: Readonly<Record<DefaultTemplateKey, DefaultTemplateText>>
}

const STAGE_KINDS: Record<DefaultStageKey, StageKind> = {
  prospect: 'open',
  firstContact: 'open',
  quoteSent: 'open',
  negotiation: 'open',
  won: 'won',
  lost: 'lost',
}

const TEMPLATE_CHANNELS: Record<DefaultTemplateKey, TemplateChannel> = {
  quoteWhatsapp: 'whatsapp',
  silenceWhatsapp: 'whatsapp',
  closingWhatsapp: 'whatsapp',
  firstContactWhatsapp: 'whatsapp',
  quoteEmail: 'email',
  silenceEmail: 'email',
}

export type StageRename = { id: string; name: string }
export type TemplateRewrite = { id: string; name: string; subject: string | null; body: string }

export function localizeDefaults(input: {
  stages: Pick<Stage, 'id' | 'name' | 'kind'>[]
  templates: Pick<MessageTemplate, 'id' | 'name' | 'channel' | 'subject' | 'body'>[]
  from: DefaultTexts
  to: DefaultTexts
}): { stages: StageRename[]; templates: TemplateRewrite[] } {
  const { from, to } = input
  const stageKeys = Object.keys(STAGE_KINDS) as DefaultStageKey[]
  const templateKeys = Object.keys(TEMPLATE_CHANNELS) as DefaultTemplateKey[]

  const stages = input.stages.flatMap((stage) => {
    const key = stageKeys.find(
      (k) => STAGE_KINDS[k] === stage.kind && from.stages[k] === stage.name,
    )
    return key && to.stages[key] !== stage.name ? [{ id: stage.id, name: to.stages[key] }] : []
  })

  const templates = input.templates.flatMap((tpl) => {
    const key = templateKeys.find((k) => {
      const original = from.templates[k]
      return (
        TEMPLATE_CHANNELS[k] === tpl.channel &&
        original.name === tpl.name &&
        original.body === tpl.body &&
        (original.subject ?? null) === (tpl.subject ?? null)
      )
    })
    return key ? [{ id: tpl.id, ...to.templates[key] }] : []
  })

  return { stages, templates }
}

/**
 * Étapes et modèles de messages créés par la base à l'inscription (en français).
 * Au premier choix de langue, on les traduit — seulement s'ils n'ont pas été modifiés.
 * Fonctions pures : les textes par défaut de chaque langue sont passés en paramètre.
 */

export type DefaultStageKey =
  'prospect' | 'firstContact' | 'quoteSent' | 'negotiation' | 'won' | 'lost'

export type DefaultTemplateKey =
  | 'whatsappAfterQuote'
  | 'whatsappSilence'
  | 'whatsappClosing'
  | 'whatsappFirstContact'
  | 'emailAfterQuote'
  | 'emailSilence'

export type TemplateChannel = 'whatsapp' | 'email'

export type DefaultTemplateText = { name: string; subject?: string; body: string }

export type DefaultContent = {
  stages: Record<DefaultStageKey, string>
  templates: Record<DefaultTemplateKey, DefaultTemplateText>
}

export const TEMPLATE_CHANNELS: Record<DefaultTemplateKey, TemplateChannel> = {
  whatsappAfterQuote: 'whatsapp',
  whatsappSilence: 'whatsapp',
  whatsappClosing: 'whatsapp',
  whatsappFirstContact: 'whatsapp',
  emailAfterQuote: 'email',
  emailSilence: 'email',
}

type StageLike = { id: string; name: string }
type TemplateLike = {
  id: string
  channel: string
  name: string
  subject: string | null
  body: string
}

export type StageRename = { id: string; name: string }
export type TemplateRewrite = { id: string; name: string; subject: string | null; body: string }

const sameText = (a: string | null | undefined, b: string | null | undefined) =>
  (a ?? '').trim() === (b ?? '').trim()

/** Étapes encore au nom par défaut `from`, renommées dans la langue `to`. */
export function localizeStages(
  stages: readonly StageLike[],
  from: DefaultContent,
  to: DefaultContent,
): StageRename[] {
  const renames: StageRename[] = []
  for (const stage of stages) {
    const key = (Object.keys(from.stages) as DefaultStageKey[]).find((k) =>
      sameText(from.stages[k], stage.name),
    )
    if (key && to.stages[key] !== stage.name) renames.push({ id: stage.id, name: to.stages[key] })
  }
  return renames
}

/** Modèles identiques au modèle par défaut `from` (canal, nom, objet, texte), réécrits dans `to`. */
export function localizeTemplates(
  templates: readonly TemplateLike[],
  from: DefaultContent,
  to: DefaultContent,
): TemplateRewrite[] {
  const rewrites: TemplateRewrite[] = []
  for (const tpl of templates) {
    const key = (Object.keys(from.templates) as DefaultTemplateKey[]).find((k) => {
      const ref = from.templates[k]
      return (
        TEMPLATE_CHANNELS[k] === tpl.channel &&
        sameText(ref.name, tpl.name) &&
        sameText(ref.subject, tpl.subject) &&
        sameText(ref.body, tpl.body)
      )
    })
    if (!key) continue
    const target = to.templates[key]
    const next = {
      id: tpl.id,
      name: target.name,
      subject: target.subject ?? null,
      body: target.body,
    }
    if (next.name !== tpl.name || next.subject !== tpl.subject || next.body !== tpl.body) {
      rewrites.push(next)
    }
  }
  return rewrites
}

import { ChevronDown } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { OpportunityWithContact } from '@/data/opportunities'
import { texts } from '@/i18n'
import { cn } from '@/lib/utils'
import type { Stage, StageKind } from '@/types/database'

const t = texts.opportunities.stage

const dotClass: Record<StageKind, string> = {
  open: 'bg-fg-secondary',
  won: 'bg-success',
  lost: 'bg-danger',
}

/** Pastille de couleur d'une étape (bleue pour l'étape courante). */
export function StageDot({ kind, current }: { kind: StageKind; current?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn('size-2 shrink-0 rounded-full', current ? 'bg-info' : dotClass[kind])}
    />
  )
}

/** Liste des étapes en boutons radio, pour un menu déroulant ou un sous-menu. */
export function StageRadioItems({
  stages,
  currentId,
  onSelect,
}: {
  stages: Stage[]
  currentId: string
  onSelect: (stage: Stage) => void
}) {
  return (
    <DropdownMenuRadioGroup value={currentId}>
      {stages.map((stage) => (
        <DropdownMenuRadioItem
          key={stage.id}
          value={stage.id}
          onSelect={() => onSelect(stage)}
          className="min-w-56"
        >
          <StageDot kind={stage.kind} current={stage.id === currentId} />
          <span className="flex-1">{stage.name}</span>
          <span className="text-small text-fg-secondary">
            {texts.opportunities.probability(stage.default_probability)}
          </span>
        </DropdownMenuRadioItem>
      ))}
    </DropdownMenuRadioGroup>
  )
}

/** Sélecteur d'étape de la fiche opportunité (capture 14). */
export function StageSelect({
  stages,
  opportunity,
  onSelect,
}: {
  stages: Stage[]
  opportunity: OpportunityWithContact
  onSelect: (stage: Stage) => void
}) {
  const current = stages.find((s) => s.id === opportunity.stage_id)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="secondary"
          className="bg-muted"
          aria-label={t.current(current?.name ?? '')}
        >
          {current?.name}
          <ChevronDown strokeWidth={1.75} aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-w-72">
        <StageRadioItems stages={stages} currentId={opportunity.stage_id} onSelect={onSelect} />
        <p className="px-2 pt-2 pb-1 text-caption text-fg-secondary">{t.hint}</p>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

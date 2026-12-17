import { ExternalLink, MoreHorizontal, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { OpportunityWithContact } from '@/data/opportunities'
import { todayString } from '@/domain/followUp'
import { formatMoney } from '@/domain/money'
import { StageRadioItems } from '@/features/opportunities/stageChange'
import { followUpBadge } from '@/features/opportunities/followUpLabel'
import { fr } from '@/i18n/fr'
import { formatDayMonth, localDay } from '@/lib/format'
import type { Stage } from '@/types/database'

const t = fr.pipeline.card

/** Badge en bas à droite : relance pour une étape ouverte, date de clôture sinon. */
function cardBadge(opp: OpportunityWithContact, stage: Stage | undefined) {
  if (stage?.kind === 'won' && opp.won_at)
    return {
      label: fr.pipeline.wonOn(formatDayMonth(localDay(opp.won_at))),
      tone: 'success' as const,
    }
  if (stage?.kind === 'lost' && opp.lost_at)
    return {
      label: opp.lost_reason
        ? fr.lost.badge(fr.lostReasons[opp.lost_reason])
        : fr.pipeline.lostOn(formatDayMonth(localDay(opp.lost_at))),
      tone: 'neutral' as const,
    }
  return followUpBadge(opp, todayString())
}

/** Contenu visuel d'une carte (réutilisé par la carte qui suit le pointeur). */
export function CardBody({
  opportunity,
  stage,
  menu,
  linkFocusable = false,
}: {
  opportunity: OpportunityWithContact
  stage: Stage | undefined
  menu?: ReactNode
  /** Sur desktop, la carte elle-même est focalisable (Entrée ouvre, Espace déplace). */
  linkFocusable?: boolean
}) {
  const badge = cardBadge(opportunity, stage)
  const subtitle = [opportunity.contact?.name, opportunity.contact?.company]
    .filter(Boolean)
    .join(' · ')
  return (
    <>
      <div className="flex items-start gap-2">
        <h3 className="min-w-0 flex-1 text-body-strong break-words text-fg">
          <Link
            to={`/opportunites/${opportunity.id}`}
            tabIndex={linkFocusable ? undefined : -1}
            className="rounded-sm after:absolute after:inset-0 after:content-['']"
            draggable={false}
          >
            {opportunity.title}
          </Link>
        </h3>
        {menu}
      </div>
      {subtitle && <p className="mt-0.5 truncate text-small text-fg-secondary">{subtitle}</p>}
      <div className="mt-2 flex items-center gap-2">
        <span className="text-body-strong whitespace-nowrap text-fg">
          {formatMoney(opportunity.amount_minor, opportunity.currency)}
        </span>
        <span className="text-small text-fg-secondary">
          {fr.opportunities.probability(opportunity.probability)}
        </span>
        <Badge tone={badge.tone} className="ml-auto">
          {badge.label}
        </Badge>
      </div>
    </>
  )
}

/** Menu « … » d'une carte : Ouvrir, Changer d'étape, Supprimer. */
export function CardMenu({
  opportunity,
  stages,
  onOpen,
  onMove,
  onDelete,
}: {
  opportunity: OpportunityWithContact
  stages: Stage[]
  onOpen: () => void
  onMove: (stage: Stage) => void
  onDelete: () => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="relative z-10 -mt-1 -mr-1 size-7 px-0 text-fg-secondary"
          aria-label={t.more(opportunity.title)}
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <MoreHorizontal strokeWidth={1.75} aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onOpen}>
          <ExternalLink aria-hidden />
          {t.open}
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>{t.move}</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <StageRadioItems stages={stages} currentId={opportunity.stage_id} onSelect={onMove} />
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="danger" onSelect={onDelete}>
          <Trash2 aria-hidden />
          {t.delete}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

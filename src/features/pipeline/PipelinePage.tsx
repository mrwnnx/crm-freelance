import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCorners,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
} from '@dnd-kit/core'
import { Info, KanbanSquare, Plus } from 'lucide-react'
import { useMemo, useState, type KeyboardEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'

import { Chips } from '@/components/Chips'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { PageHeader } from '@/components/PageHeader'
import { SearchInput } from '@/components/SearchInput'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { OpportunityWithContact } from '@/data/opportunities'
import { buildColumns, openSummary, type Column } from '@/domain/pipeline'
import { useIsDesktop } from '@/hooks/useMediaQuery'
import { useDeleteOpportunity, useOpportunities } from '@/features/opportunities/hooks'
import { OpportunityFormDialog } from '@/features/opportunities/OpportunityFormDialog'
import { useStageChanger } from '@/features/opportunities/useStageChanger'
import { usePreferences } from '@/features/settings/hooks'
import { texts } from '@/i18n'
import { formatMoney } from '@/lib/format'
import { errorMessage } from '@/lib/errors'
import { cn } from '@/lib/utils'
import type { Stage } from '@/types/database'

import { useStages } from './hooks'
import { cardClasses } from './cardClasses'
import { CardBody, CardMenu } from './OpportunityCard'

const t = texts.pipeline
type ClosedFilter = 'recent' | 'all'
type BoardColumn = Column<Stage, OpportunityWithContact>

type CardActions = {
  stages: Stage[]
  onMove: (opp: OpportunityWithContact, stage: Stage) => void
  onDelete: (opp: OpportunityWithContact) => void
}

export function PipelinePage() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const { currency } = usePreferences()
  const stages = useStages()
  const opportunities = useOpportunities()
  const changer = useStageChanger(stages.data)
  const remove = useDeleteOpportunity()

  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const [closedFilter, setClosedFilter] = useState<ClosedFilter>('recent')
  const [creating, setCreating] = useState<{ stageId?: string } | null>(null)
  const [deleting, setDeleting] = useState<OpportunityWithContact | null>(null)

  const setQuery = (value: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set('q', value)
        else next.delete('q')
        return next
      },
      { replace: true },
    )

  const columns = useMemo(
    () =>
      buildColumns(stages.data ?? [], opportunities.data ?? [], {
        currency,
        query,
        showAllClosed: closedFilter === 'all',
      }),
    [stages.data, opportunities.data, currency, query, closedFilter],
  )
  const summary = openSummary(stages.data ?? [], opportunities.data ?? [], currency)
  const inProgress = texts.opportunities.inProgress(formatMoney(summary.total, currency))

  const actions: CardActions = {
    stages: stages.data ?? [],
    onMove: (opp, stage) => changer.requestMove(opp, stage.id),
    onDelete: setDeleting,
  }

  const newButton = (
    <Button onClick={() => setCreating({})} className="max-md:hidden">
      <Plus strokeWidth={2} aria-hidden />
      {texts.opportunities.newOpportunity}
    </Button>
  )

  let content
  if (stages.isError || opportunities.isError) {
    content = (
      <ErrorState
        error={stages.error ?? opportunities.error}
        onRetry={() => {
          void stages.refetch()
          void opportunities.refetch()
        }}
      />
    )
  } else if (stages.isPending || opportunities.isPending) {
    content = <BoardSkeleton />
  } else if (opportunities.data.length === 0) {
    content = (
      <EmptyState
        icon={KanbanSquare}
        title={t.empty.title}
        description={t.empty.description}
        action={
          <Button onClick={() => setCreating({})}>
            <Plus strokeWidth={2} aria-hidden />
            {t.empty.action}
          </Button>
        }
      />
    )
  } else if (isDesktop) {
    content = (
      <Board
        columns={columns}
        actions={actions}
        onRequestMove={(opp, stageId) => changer.requestMove(opp, stageId)}
        onAdd={(stageId) => setCreating({ stageId })}
        onOpen={(opp) => navigate(`/opportunites/${opp.id}`)}
      />
    )
  } else {
    content = (
      <MobilePipeline
        columns={columns}
        actions={actions}
        currency={currency}
        closedFilter={closedFilter}
        onClosedFilterChange={setClosedFilter}
      />
    )
  }

  const hasData = Boolean(opportunities.data?.length)

  return (
    <>
      <PageHeader
        title={texts.pages.pipeline.title}
        subtitle={
          opportunities.data
            ? isDesktop
              ? `${texts.opportunities.count(summary.count)} · ${inProgress}`
              : inProgress
            : texts.pages.pipeline.subtitle
        }
        actions={newButton}
      />

      {hasData && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <SearchInput
            value={query}
            onValueChange={setQuery}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchLabel}
            className="w-full md:w-72"
          />
          {isDesktop && (
            <>
              <ClosedFilterChips value={closedFilter} onChange={setClosedFilter} />
              <p className="ml-auto text-small text-fg-secondary">{t.dragHint}</p>
            </>
          )}
        </div>
      )}

      {content}

      <OpportunityFormDialog
        open={creating !== null}
        onOpenChange={(open) => !open && setCreating(null)}
        defaultStageId={creating?.stageId}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={texts.opportunities.delete.title(deleting?.title ?? '')}
        description={texts.opportunities.delete.description}
        confirmLabel={texts.opportunities.delete.confirm}
        pending={remove.isPending}
        onConfirm={() =>
          deleting &&
          remove.mutate(deleting.id, {
            onSuccess: () => {
              toast(texts.opportunities.delete.done)
              setDeleting(null)
            },
            onError: (err) => toast.error(errorMessage(err)),
          })
        }
      />
      {changer.dialog}
    </>
  )
}

function ClosedFilterChips({
  value,
  onChange,
}: {
  value: ClosedFilter
  onChange: (value: ClosedFilter) => void
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-small text-fg-secondary" aria-hidden>
        {t.closedFilterLabel}
      </span>
      <Chips
        label={t.closedFilterLabel}
        value={value}
        onChange={onChange}
        options={[
          { value: 'recent', label: t.closedFilters.recent },
          { value: 'all', label: t.closedFilters.all },
        ]}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Kanban desktop                                                      */
/* ------------------------------------------------------------------ */

/** Flèches gauche / droite : saute d'une colonne à la suivante pendant un déplacement au clavier. */
const columnCoordinates: KeyboardCoordinateGetter = (event, { context }) => {
  if (event.code !== 'ArrowLeft' && event.code !== 'ArrowRight') return undefined
  event.preventDefault()
  const { collisionRect, droppableRects, droppableContainers, over } = context
  if (!collisionRect) return undefined
  const rects = droppableContainers
    .getEnabled()
    .map((c) => ({ id: c.id, rect: droppableRects.get(c.id) }))
    .filter((c): c is { id: typeof c.id; rect: NonNullable<typeof c.rect> } => Boolean(c.rect))
    .sort((a, b) => a.rect.left - b.rect.left)
  const current = rects.findIndex((c) => c.id === over?.id)
  const next = Math.min(
    rects.length - 1,
    Math.max(0, current + (event.code === 'ArrowRight' ? 1 : -1)),
  )
  const target = rects[next]
  if (!target) return undefined
  return {
    x: target.rect.left + (target.rect.width - collisionRect.width) / 2,
    y: target.rect.top + 48,
  }
}

function Board({
  columns,
  actions,
  onRequestMove,
  onAdd,
  onOpen,
}: {
  columns: BoardColumn[]
  actions: CardActions
  onRequestMove: (opp: OpportunityWithContact, stageId: string) => void
  onAdd: (stageId: string) => void
  onOpen: (opp: OpportunityWithContact) => void
}) {
  const [active, setActive] = useState<OpportunityWithContact | null>(null)
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: columnCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter', 'Tab'] },
    }),
  )

  const stageName = (id: unknown) => columns.find((c) => c.stage.id === id)?.stage.name ?? ''
  const titleOf = (id: unknown) =>
    columns.flatMap((c) => c.items).find((o) => o.id === id)?.title ?? ''
  const announcements: Announcements = {
    onDragStart: ({ active }) => t.dnd.start(titleOf(active.id)),
    onDragOver: ({ active, over }) =>
      over ? t.dnd.over(titleOf(active.id), stageName(over.id)) : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? t.dnd.dropped(titleOf(active.id), stageName(over.id))
        : t.dnd.cancel(titleOf(active.id)),
    onDragCancel: ({ active }) => t.dnd.cancel(titleOf(active.id)),
  }

  const onDragStart = ({ active }: DragStartEvent) =>
    setActive(columns.flatMap((c) => c.items).find((o) => o.id === active.id) ?? null)

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActive(null)
    const opp = columns.flatMap((c) => c.items).find((o) => o.id === active.id)
    if (opp && over && over.id !== opp.stage_id) onRequestMove(opp, String(over.id))
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActive(null)}
      accessibility={{
        announcements,
        screenReaderInstructions: { draggable: t.dnd.instructions },
      }}
    >
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-4 md:-mx-8 md:px-8">
        {columns.map((column) => (
          <BoardColumnView
            key={column.stage.id}
            column={column}
            actions={actions}
            onAdd={onAdd}
            onOpen={onOpen}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>
        {active && (
          <div className={cn(cardClasses, 'w-[256px] -rotate-2 shadow-dialog')}>
            <CardBody
              opportunity={active}
              stage={columns.find((c) => c.stage.id === active.stage_id)?.stage}
            />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}

function BoardColumnView({
  column,
  actions,
  onAdd,
  onOpen,
}: {
  column: BoardColumn
  actions: CardActions
  onAdd: (stageId: string) => void
  onOpen: (opp: OpportunityWithContact) => void
}) {
  const { currency } = usePreferences()
  const { setNodeRef, isOver, active } = useDroppable({ id: column.stage.id })
  const { stage, items, total } = column
  const isSource = active?.data.current?.stageId === stage.id
  return (
    <section
      ref={setNodeRef}
      aria-label={t.columnLabel(stage.name, items.length)}
      className={cn(
        'flex w-[280px] shrink-0 flex-col rounded-lg bg-muted p-2 outline-2 outline-offset-[-2px] outline-transparent transition-[outline-color]',
        isOver && !isSource && 'outline-border-strong outline-dashed',
      )}
    >
      <header className="flex items-center gap-2 px-1.5 pt-1 pb-2.5">
        <h2 className="text-body-strong text-fg">{stage.name}</h2>
        <span className="text-small text-fg-secondary">{items.length}</span>
        <span className="ml-auto text-small text-fg-secondary">{formatMoney(total, currency)}</span>
      </header>
      <ul className="flex min-h-16 flex-col gap-2">
        {items.map((opp) => (
          <li key={opp.id}>
            <DraggableCard opportunity={opp} stage={stage} actions={actions} onOpen={onOpen} />
          </li>
        ))}
      </ul>
      {stage.kind === 'open' && (
        <Button
          variant="ghost"
          size="sm"
          className="mt-2 self-center text-fg-secondary"
          aria-label={t.addTo(stage.name)}
          onClick={() => onAdd(stage.id)}
        >
          <Plus strokeWidth={2} aria-hidden />
          {t.add}
        </Button>
      )}
    </section>
  )
}

function DraggableCard({
  opportunity,
  stage,
  actions,
  onOpen,
}: {
  opportunity: OpportunityWithContact
  stage: Stage
  actions: CardActions
  onOpen: (opp: OpportunityWithContact) => void
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: opportunity.id,
    data: { stageId: stage.id },
  })
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    listeners?.onKeyDown?.(event)
    if (event.key === 'Enter' && !isDragging && event.target === event.currentTarget) {
      onOpen(opportunity)
    }
  }
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onKeyDown={onKeyDown}
      aria-roledescription={t.dnd.roleDescription}
      aria-label={opportunity.title}
      className={cn(
        cardClasses,
        'cursor-grab touch-manipulation active:cursor-grabbing',
        isDragging && 'opacity-40',
      )}
    >
      <CardBody
        opportunity={opportunity}
        stage={stage}
        menu={
          <CardMenu
            opportunity={opportunity}
            stages={actions.stages}
            onOpen={() => onOpen(opportunity)}
            onMove={(s) => actions.onMove(opportunity, s)}
            onDelete={() => actions.onDelete(opportunity)}
          />
        }
      />
    </div>
  )
}

function BoardSkeleton() {
  return (
    <div className="flex gap-3 overflow-hidden" role="status" aria-label={texts.common.loading}>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex w-[280px] shrink-0 flex-col gap-2 rounded-lg bg-muted p-2">
          <Skeleton className="mx-1.5 my-1 h-4 w-28" />
          {[0, 1].map((j) => (
            <Skeleton key={j} className="h-[84px] rounded-md" />
          ))}
        </div>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Mobile : onglets d'étapes + liste                                   */
/* ------------------------------------------------------------------ */

function MobilePipeline({
  columns,
  actions,
  currency,
  closedFilter,
  onClosedFilterChange,
}: {
  columns: BoardColumn[]
  actions: CardActions
  currency: string
  closedFilter: ClosedFilter
  onClosedFilterChange: (value: ClosedFilter) => void
}) {
  const navigate = useNavigate()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const column = columns.find((c) => c.stage.id === selectedId) ?? columns[0]
  if (!column) return null
  const { stage, items, total } = column

  return (
    <>
      <Chips
        label={t.stagesLabel}
        variant="solid"
        value={stage.id}
        onChange={setSelectedId}
        options={columns.map((c) => ({
          value: c.stage.id,
          label: c.stage.name,
          count: c.items.length,
        }))}
        className="-mx-4 mb-4 flex-nowrap overflow-x-auto px-4 pb-1"
      />
      {stage.kind !== 'open' && (
        <div className="mb-3">
          <ClosedFilterChips value={closedFilter} onChange={onClosedFilterChange} />
        </div>
      )}
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-small text-fg-secondary">{t.columnSummary(stage.name, items.length)}</p>
        <p className="text-body-strong text-fg">{formatMoney(total, currency)}</p>
      </div>
      {items.length === 0 ? (
        <p className="rounded-md border border-dashed border-border-strong p-6 text-center text-small text-fg-secondary">
          {t.emptyColumn}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((opp) => (
            <li key={opp.id} className={cn(cardClasses, 'p-4')}>
              <CardBody
                opportunity={opp}
                stage={stage}
                linkFocusable
                menu={
                  <CardMenu
                    opportunity={opp}
                    stages={actions.stages}
                    onOpen={() => navigate(`/opportunites/${opp.id}`)}
                    onMove={(s) => actions.onMove(opp, s)}
                    onDelete={() => actions.onDelete(opp)}
                  />
                }
              />
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 flex items-center justify-center gap-1.5 text-small text-fg-secondary">
        <Info className="size-4" strokeWidth={1.75} aria-hidden />
        {t.mobileHint}
      </p>
    </>
  )
}

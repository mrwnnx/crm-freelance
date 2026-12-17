import { ArrowDown, ArrowUp, Lock, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ErrorState } from '@/components/ErrorState'
import { Spinner } from '@/components/Spinner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { canDeleteStage, moveStageIds, orderedStageIds } from '@/domain/stages'
import { useOpportunities } from '@/features/opportunities/hooks'
import { texts } from '@/i18n'
import { errorMessage } from '@/lib/errors'
import { cn } from '@/lib/utils'
import type { Stage } from '@/types/database'

import { useAddStage, useDeleteStage, useReorderStages, useStages, useUpdateStage } from './hooks'

const t = texts.stagesSettings

/** Réglages → Étapes du pipeline (docs/SPEC_V2.md §3.4). */
export function StagesSection() {
  const stages = useStages()
  const opportunities = useOpportunities()
  const add = useAddStage()
  const reorder = useReorderStages()
  const remove = useDeleteStage()
  const [deleting, setDeleting] = useState<Stage | null>(null)

  const list = stages.data ?? []
  const ordered = orderedStageIds(list).flatMap((id) => list.find((s) => s.id === id) ?? [])
  const openCount = list.filter((s) => s.kind === 'open').length

  const onMove = (id: string, direction: -1 | 1) => {
    const ids = moveStageIds(list, id, direction)
    if (ids) reorder.mutate(ids, { onError: (err) => toast.error(errorMessage(err)) })
  }

  const onDelete = (stage: Stage) => {
    const check = canDeleteStage(list, stage.id, opportunities.data ?? [])
    if (check.ok) setDeleting(stage)
    else toast.error(check.reason === 'notEmpty' ? t.notEmpty(check.count ?? 0) : t.lastOpen)
  }

  return (
    <section
      aria-labelledby="settings-stages"
      className="rounded-lg border border-border bg-surface p-5 max-md:p-4"
    >
      <h2 id="settings-stages" className="text-title-2 text-fg">
        {t.title}
      </h2>
      <p className="mt-1 mb-4 text-small text-fg-secondary">{t.help}</p>
      {stages.isPending ? (
        <div className="flex justify-center py-6">
          <Spinner />
        </div>
      ) : stages.isError ? (
        <ErrorState error={stages.error} onRetry={() => void stages.refetch()} />
      ) : (
        <>
          <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
            {ordered.map((stage, index) => (
              <StageRow
                key={`${stage.id}-${stage.name}-${stage.default_probability}`}
                stage={stage}
                isFirst={index === 0}
                isLastOpen={index === openCount - 1}
                busy={reorder.isPending}
                onMove={(d) => onMove(stage.id, d)}
                onDelete={() => onDelete(stage)}
              />
            ))}
          </ul>
          <Button
            variant="secondary"
            size="sm"
            className="mt-3"
            loading={add.isPending}
            onClick={() =>
              add.mutate(
                { stages: list, name: t.newName },
                {
                  onSuccess: () => toast(t.added),
                  onError: (err) => toast.error(errorMessage(err)),
                },
              )
            }
          >
            <Plus strokeWidth={2} aria-hidden />
            {t.add}
          </Button>
        </>
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t.deleteTitle(deleting?.name ?? '')}
        description={t.deleteDescription}
        confirmLabel={t.deleteConfirm}
        pending={remove.isPending}
        onConfirm={() =>
          deleting &&
          remove.mutate(deleting.id, {
            onSuccess: () => {
              toast(t.deleted)
              setDeleting(null)
            },
            onError: (err) => toast.error(errorMessage(err)),
          })
        }
      />
    </section>
  )
}

function StageRow({
  stage,
  isFirst,
  isLastOpen,
  busy,
  onMove,
  onDelete,
}: {
  stage: Stage
  isFirst: boolean
  isLastOpen: boolean
  busy: boolean
  onMove: (direction: -1 | 1) => void
  onDelete: () => void
}) {
  const update = useUpdateStage()
  const [name, setName] = useState(stage.name)
  const [probability, setProbability] = useState(String(stage.default_probability))
  const [error, setError] = useState<string>()
  const isOpen = stage.kind === 'open'

  const save = () => {
    const trimmed = name.trim()
    const prob = Number(probability)
    if (trimmed.length < 1 || trimmed.length > 40) return setError(t.nameRequired)
    if (!Number.isInteger(prob) || prob < 0 || prob > 100) return setError(t.probabilityRange)
    setError(undefined)
    if (trimmed === stage.name && prob === stage.default_probability) return
    update.mutate(
      { id: stage.id, patch: { name: trimmed, ...(isOpen ? { default_probability: prob } : {}) } },
      {
        onSuccess: () => toast(t.saved),
        onError: (err) => toast.error(errorMessage(err)),
      },
    )
  }
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      save()
    }
  }

  return (
    <li className="flex flex-col gap-1 px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          aria-label={t.name(stage.name)}
          aria-invalid={error ? true : undefined}
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          onBlur={save}
          onKeyDown={onKeyDown}
          className="min-w-0 flex-1 max-md:basis-full"
        />
        {isOpen ? (
          <div className="flex shrink-0 items-center gap-1">
            <Input
              aria-label={t.probability(stage.name)}
              value={probability}
              type="number"
              inputMode="numeric"
              min={0}
              max={100}
              onChange={(e) => setProbability(e.target.value)}
              onBlur={save}
              onKeyDown={onKeyDown}
              className="w-16 text-right"
            />
            <span className="text-small text-fg-secondary">%</span>
          </div>
        ) : (
          <span className="flex shrink-0 items-center gap-1 text-small text-fg-secondary">
            <Lock className="size-3.5" strokeWidth={1.75} aria-hidden />
            {t.fixed}
          </span>
        )}
        <div className={cn('ml-auto flex shrink-0 items-center gap-0.5', !isOpen && 'invisible')}>
          <IconButton
            label={t.moveUp(stage.name)}
            icon={ArrowUp}
            disabled={!isOpen || isFirst || busy}
            onClick={() => onMove(-1)}
          />
          <IconButton
            label={t.moveDown(stage.name)}
            icon={ArrowDown}
            disabled={!isOpen || isLastOpen || busy}
            onClick={() => onMove(1)}
          />
          <IconButton
            label={t.remove(stage.name)}
            icon={Trash2}
            disabled={!isOpen}
            onClick={onDelete}
          />
        </div>
      </div>
      {error && <p className="text-small text-danger">{error}</p>}
    </li>
  )
}

function IconButton({
  label,
  icon: Icon,
  onClick,
  disabled,
}: {
  label: string
  icon: typeof Plus
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
    >
      <Icon strokeWidth={1.75} aria-hidden />
    </Button>
  )
}

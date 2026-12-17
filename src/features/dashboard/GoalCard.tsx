import { Target } from 'lucide-react'
import { Link } from 'react-router'

import { Button } from '@/components/ui/button'
import type { GoalProgress } from '@/domain/goals'
import { texts } from '@/i18n'
import { formatMoney } from '@/lib/format'
import { cn } from '@/lib/utils'

const t = texts.goal

const toneBar = { warning: 'bg-warning', info: 'bg-info', success: 'bg-success' } as const

/** Carte « Objectif du mois » : barre unique avec repères Charges et Objectif. */
export function GoalCard({
  progress,
  currency,
  workingDays,
  compact = false,
  className,
}: {
  progress: GoalProgress
  currency: string
  workingDays: number
  compact?: boolean
  className?: string
}) {
  const money = (minor: number) => formatMoney(minor, currency)
  const pct = Math.round(progress.ratio * 100)
  return (
    <section
      aria-labelledby={compact ? 'goal-card-compact' : 'goal-card'}
      className={cn('rounded-lg border border-border bg-surface p-5 max-md:p-4', className)}
    >
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 id={compact ? 'goal-card-compact' : 'goal-card'} className="text-title-2 text-fg">
          {t.title}
        </h2>
        <span className="text-body-strong text-fg">{t.percent(pct)}</span>
      </div>
      <p className="text-body text-fg">{t.progress(money(progress.won), money(progress.goal))}</p>

      <div className="relative mt-3 mb-1">
        <div
          role="progressbar"
          aria-label={t.title}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.min(100, pct)}
          aria-valuetext={t.progress(money(progress.won), money(progress.goal))}
          className="h-2.5 overflow-hidden rounded-full bg-muted"
        >
          <div
            className={cn('h-full rounded-full transition-[width]', toneBar[progress.tone])}
            style={{ width: `${progress.barPercent}%` }}
          />
        </div>
        {progress.chargesPercent !== null && (
          <Marker percent={progress.chargesPercent} label={t.charges} />
        )}
        <Marker percent={progress.goalPercent} label={t.goal} />
      </div>
      <div className="relative h-5 text-caption text-fg-secondary" aria-hidden>
        {progress.chargesPercent !== null && (
          <MarkerLabel percent={progress.chargesPercent} label={t.charges} />
        )}
        <MarkerLabel percent={progress.goalPercent} label={t.goal} />
      </div>

      <p className="mt-2 text-small text-fg-secondary">
        {progress.remaining === 0 ? t.reached : t.remaining(money(progress.remaining))}
        {progress.remaining > 0 && progress.dealsRemaining !== null && (
          <> · {t.dealsRemaining(progress.dealsRemaining)}</>
        )}
      </p>

      {compact ? (
        <Button asChild variant="secondary" size="sm" className="mt-3">
          <Link to="/tableau-de-bord">{t.seeDashboard}</Link>
        </Button>
      ) : (
        <dl className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
          {progress.minTjm !== null && (
            <div>
              <dt className="text-small text-fg-secondary">{t.minTjm}</dt>
              <dd className="text-title-2 text-fg">{t.perDay(money(progress.minTjm))}</dd>
            </div>
          )}
          <div>
            <dt className="text-small text-fg-secondary">{t.goalTjm}</dt>
            <dd className="text-title-2 text-fg">{t.perDay(money(progress.goalTjm))}</dd>
          </div>
          <p className="text-small text-fg-secondary sm:col-span-2">{t.workingDays(workingDays)}</p>
        </dl>
      )}
    </section>
  )
}

function Marker({ percent, label }: { percent: number; label: string }) {
  return (
    <span
      aria-hidden
      title={label}
      className="absolute -top-1 h-[18px] w-0.5 -translate-x-1/2 rounded-full bg-fg rtl:translate-x-1/2"
      style={{ insetInlineStart: `${percent}%` }}
    />
  )
}

function MarkerLabel({ percent, label }: { percent: number; label: string }) {
  return (
    <span
      className={cn(
        'absolute top-0.5 whitespace-nowrap',
        percent >= 85
          ? '-translate-x-full rtl:translate-x-full'
          : percent <= 15
            ? ''
            : '-translate-x-1/2 rtl:translate-x-1/2',
      )}
      style={{ insetInlineStart: `${percent}%` }}
    >
      {label}
    </span>
  )
}

/** Sans objectif : invitation à le fixer dans les Réglages. */
export function SetGoalCard({ className }: { className?: string }) {
  return (
    <section
      aria-labelledby="goal-empty"
      className={cn('rounded-lg border border-border bg-surface p-5 max-md:p-4', className)}
    >
      <h2 id="goal-empty" className="flex items-center gap-2 text-title-2 text-fg">
        <Target className="size-5" strokeWidth={1.75} aria-hidden />
        {t.setTitle}
      </h2>
      <p className="mt-1 text-body text-fg-secondary">{t.setHelp}</p>
      <Button asChild className="mt-3">
        <Link to="/reglages#objectif">{t.setAction}</Link>
      </Button>
    </section>
  )
}

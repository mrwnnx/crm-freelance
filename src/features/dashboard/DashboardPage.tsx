import { AlertTriangle, ArrowRight } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'

import { Chips } from '@/components/Chips'
import { ErrorState } from '@/components/ErrorState'
import { PageHeader } from '@/components/PageHeader'
import { Spinner } from '@/components/Spinner'
import {
  dashboardStats,
  DASHBOARD_PERIODS,
  periodRange,
  type DashboardPeriod,
} from '@/domain/dashboard'
import { todayString } from '@/domain/followUp'
import { useContacts } from '@/features/contacts/hooks'
import { useOpportunities } from '@/features/opportunities/hooks'
import { useStages } from '@/features/pipeline/hooks'
import { usePreferences } from '@/features/settings/hooks'
import { texts } from '@/i18n'
import { formatMoney } from '@/lib/format'
import { cn } from '@/lib/utils'

import { GoalCard, SetGoalCard } from './GoalCard'
import { useGoal } from './hooks'

const t = texts.dashboard

export function DashboardPage() {
  const [period, setPeriod] = useState<DashboardPeriod>('month')
  const { currency } = usePreferences()
  const opportunities = useOpportunities()
  const contacts = useContacts()
  const stages = useStages()
  const goal = useGoal()
  const today = todayString()

  const stats = useMemo(
    () =>
      opportunities.data && contacts.data && stages.data
        ? dashboardStats({
            opportunities: opportunities.data,
            contacts: contacts.data,
            stages: stages.data,
            currency,
            range: periodRange(period, today),
            today,
          })
        : null,
    [opportunities.data, contacts.data, stages.data, currency, period, today],
  )
  const error = opportunities.error ?? contacts.error ?? stages.error
  const money = (minor: number) => formatMoney(minor, currency)

  return (
    <>
      <PageHeader title={texts.pages.dashboard.title} subtitle={texts.pages.dashboard.subtitle} />
      {error ? (
        <ErrorState
          error={error}
          onRetry={() => {
            void opportunities.refetch()
            void contacts.refetch()
            void stages.refetch()
          }}
        />
      ) : !stats || !goal.ready ? (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {goal.progress ? (
            <GoalCard
              progress={goal.progress}
              currency={goal.currency}
              workingDays={goal.workingDays}
            />
          ) : (
            <SetGoalCard />
          )}

          <div className="flex flex-col gap-3">
            <Chips
              label={t.period}
              value={period}
              onChange={setPeriod}
              options={DASHBOARD_PERIODS.map((p) => ({ value: p, label: t.periods[p] }))}
            />
            {stats.excluded.length > 0 && (
              <p className="flex items-center gap-1.5 text-small text-fg-secondary">
                <AlertTriangle className="size-4 text-warning" strokeWidth={1.75} aria-hidden />
                {stats.excluded.map((e) => t.excluded(e.count, e.currency)).join(' ')}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Kpi label={t.signed} value={money(stats.signedMinor)}>
              {t.signedCount(stats.signedCount)}
            </Kpi>
            <Kpi
              label={t.pipeline}
              value={money(stats.pipelineWeightedMinor)}
              help={t.pipelineHelp}
            >
              {t.pipelineGross(money(stats.pipelineGrossMinor))}
            </Kpi>
            <Kpi
              label={t.conversion}
              value={
                stats.conversion === null
                  ? '—'
                  : texts.goal.percent(Math.round(stats.conversion * 100))
              }
            >
              {stats.conversion === null
                ? t.conversionNone
                : t.conversionDetail(stats.wonCount, stats.lostCount)}
            </Kpi>
            <Kpi
              label={t.overdue}
              value={String(stats.overdue)}
              tone={stats.overdue > 0 ? 'danger' : undefined}
            >
              <Link
                to="/"
                className="inline-flex items-center gap-1 rounded-sm text-fg hover:underline"
              >
                {t.overdueLink}
                <ArrowRight className="size-3.5 rtl:-scale-x-100" strokeWidth={1.75} aria-hidden />
              </Link>
            </Kpi>
          </div>

          <section
            aria-labelledby="dashboard-sources"
            className="rounded-lg border border-border bg-surface p-5 max-md:p-4"
          >
            <h2 id="dashboard-sources" className="text-title-2 text-fg">
              {t.sources}
            </h2>
            <p className="mt-1 mb-4 text-small text-fg-secondary">{t.sourcesHelp}</p>
            {stats.sources.length === 0 ? (
              <p className="text-body text-fg-secondary">{t.sourcesEmpty}</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {stats.sources.map((row) => {
                  const max = Math.max(...stats.sources.map((r) => r.contacts))
                  return (
                    <li key={row.source} className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <span className="text-body-strong text-fg">
                          {texts.sources[row.source]}
                        </span>
                        <span className="text-small text-fg-secondary">
                          {t.sourceContacts(row.contacts)} · {t.sourceClients(row.clients)} ·{' '}
                          <span className="text-fg">{money(row.signedMinor)}</span>
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                        <div
                          className="h-full rounded-full bg-accent"
                          style={{ width: `${max ? (row.contacts / max) * 100 : 0}%` }}
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>
      )}
    </>
  )
}

function Kpi({
  label,
  value,
  help,
  tone,
  children,
}: {
  label: string
  value: string
  help?: string
  tone?: 'danger'
  children: ReactNode
}) {
  return (
    <div className="min-w-0 rounded-lg border border-border bg-surface p-4 max-md:p-3" title={help}>
      <p className="text-small text-fg-secondary">{label}</p>
      <p className={cn('mt-1 text-title-1 text-fg', tone === 'danger' && 'text-danger')}>{value}</p>
      <div className="mt-1 text-small text-fg-secondary">{children}</div>
    </div>
  )
}

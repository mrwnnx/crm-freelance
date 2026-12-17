import { ChevronRight, FileDown, FileUp, Plus, SearchX, Users } from 'lucide-react'
import { format } from 'date-fns'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'

import { Avatar } from '@/components/Avatar'
import { Chips } from '@/components/Chips'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { PageHeader } from '@/components/PageHeader'
import { SearchInput } from '@/components/SearchInput'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { contactStatus, type ContactStatus } from '@/domain/contactStatus'
import { countOpenOpportunities, matchesContactSearch } from '@/domain/contacts'
import { contactsToCsv } from '@/domain/csv'
import { texts } from '@/i18n'
import { formatRelativeDay } from '@/lib/format'
import type { ContactListItem } from '@/data/contacts'

import { ContactFormDialog } from './ContactFormDialog'
import { ImportContactsDialog } from './ImportContactsDialog'
import { useContacts } from './hooks'

type Filter = 'all' | ContactStatus
const t = texts.contacts

type Row = ContactListItem & {
  status: ContactStatus
  openCount: number
  lastActivity: string | null
}

export function ContactsPage() {
  const query = useContacts()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [creating, setCreating] = useState(false)
  const [importing, setImporting] = useState(false)
  const search = params.get('q') ?? ''
  const filterParam = params.get('statut')
  const filter: Filter =
    filterParam === 'client' || filterParam === 'prospect' ? filterParam : 'all'

  const setParam = (key: string, value: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )

  const rows = useMemo<Row[]>(
    () =>
      (query.data ?? []).map((c) => ({
        ...c,
        status: contactStatus(c.opportunities.map((o) => o.stage?.kind ?? 'open')),
        openCount: countOpenOpportunities(c.opportunities),
        lastActivity: c.activities[0]?.occurred_at ?? null,
      })),
    [query.data],
  )
  const counts = useMemo(
    () => ({
      all: rows.length,
      client: rows.filter((r) => r.status === 'client').length,
      prospect: rows.filter((r) => r.status === 'prospect').length,
    }),
    [rows],
  )
  const visible = rows.filter(
    (r) => (filter === 'all' || r.status === filter) && matchesContactSearch(r, search),
  )

  // Exporte ce qui est affiché (filtre et recherche compris).
  const exportCsv = () => {
    const csv = contactsToCsv(
      visible.map((r) => ({
        name: r.name,
        company: r.company,
        phone: r.phone,
        email: r.email,
        source: texts.sources[r.source],
        status: texts.status[r.status],
        notes: r.notes,
      })),
      texts.csv.headers,
    )
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = texts.exportCsv.file(format(new Date(), 'yyyy-MM-dd'))
    link.click()
    URL.revokeObjectURL(url)
    toast(texts.exportCsv.done(visible.length))
  }

  const newButton = (
    <>
      {rows.length > 0 && (
        <Button variant="secondary" onClick={exportCsv} title={texts.exportCsv.label}>
          <FileDown strokeWidth={1.75} aria-hidden />
          <span className="max-md:sr-only">{texts.exportCsv.button}</span>
        </Button>
      )}
      <Button variant="secondary" onClick={() => setImporting(true)}>
        <FileUp strokeWidth={1.75} aria-hidden />
        <span className="max-md:sr-only">{texts.importCsv.button}</span>
      </Button>
      <Button className="max-md:hidden" onClick={() => setCreating(true)}>
        <Plus strokeWidth={2} aria-hidden />
        {t.newContact}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        aria-label={t.newContact}
        onClick={() => setCreating(true)}
      >
        <Plus className="size-5" strokeWidth={1.75} aria-hidden />
      </Button>
    </>
  )

  return (
    <>
      <PageHeader
        title={texts.pages.contacts.title}
        subtitle={query.isSuccess ? t.count(rows.length) : texts.pages.contacts.subtitle}
        actions={newButton}
      />

      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : query.isSuccess && rows.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t.empty.title}
          description={t.empty.description}
          action={
            <Button onClick={() => setCreating(true)}>
              <Plus strokeWidth={2} aria-hidden />
              {t.empty.action}
            </Button>
          }
        />
      ) : (
        <>
          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center">
            <SearchInput
              value={search}
              onValueChange={(v) => setParam('q', v)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchLabel}
              className="md:w-80"
            />
            <Chips
              label={t.filterLabel}
              variant="solid"
              value={filter}
              onChange={(v) => setParam('statut', v === 'all' ? '' : v)}
              options={[
                { value: 'all', label: t.filters.all, count: counts.all },
                { value: 'client', label: t.filters.client, count: counts.client },
                { value: 'prospect', label: t.filters.prospect, count: counts.prospect },
              ]}
            />
          </div>

          {query.isPending ? (
            <ListSkeleton />
          ) : visible.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title={t.noResults.title}
              description={t.noResults.description}
              action={
                <Button
                  variant="secondary"
                  onClick={() => setParams(new URLSearchParams(), { replace: true })}
                >
                  {t.noResults.clear}
                </Button>
              }
            />
          ) : (
            <>
              <ContactsTable rows={visible} onOpen={(id) => navigate(`/contacts/${id}`)} />
              <ContactsList rows={visible} />
            </>
          )}
        </>
      )}

      <ImportContactsDialog open={importing} onOpenChange={setImporting} />
      <ContactFormDialog
        open={creating}
        onOpenChange={setCreating}
        onSaved={(c) => navigate(`/contacts/${c.id}`)}
      />
    </>
  )
}

function lastActivityLabel(row: Row) {
  return row.lastActivity ? formatRelativeDay(row.lastActivity) : t.neverContacted
}

/** Tableau desktop : ligne entière cliquable, chevron à droite. */
function ContactsTable({ rows, onOpen }: { rows: Row[]; onOpen: (id: string) => void }) {
  const head = 'h-9 px-3 text-left text-caption font-medium text-fg-secondary uppercase'
  return (
    <table className="w-full border-collapse max-md:hidden">
      <thead>
        <tr className="border-b border-border">
          <th scope="col" className={head}>
            {t.columns.name}
          </th>
          <th scope="col" className={`${head} max-lg:hidden`}>
            {t.columns.source}
          </th>
          <th scope="col" className={head}>
            {t.columns.status}
          </th>
          <th scope="col" className={`${head} max-lg:hidden`}>
            {t.columns.phone}
          </th>
          <th scope="col" className={head}>
            {t.columns.opportunities}
          </th>
          <th scope="col" className={head}>
            {t.columns.lastActivity}
          </th>
          <th scope="col" className="w-8">
            <span className="sr-only">{texts.common.back}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr
            key={row.id}
            onClick={() => onOpen(row.id)}
            className="h-12 cursor-pointer border-b border-border transition-colors hover:bg-muted"
          >
            <td className="px-3 py-1.5">
              <div className="flex items-center gap-2.5">
                <Avatar name={row.name} className="size-7" />
                <div className="min-w-0">
                  <Link
                    to={`/contacts/${row.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="block truncate rounded-sm text-body-strong text-fg"
                  >
                    {row.name}
                  </Link>
                  {row.company && (
                    <span className="block truncate text-small text-fg-secondary">
                      {row.company}
                    </span>
                  )}
                </div>
              </div>
            </td>
            <td className="px-3 text-body max-lg:hidden">{texts.sources[row.source]}</td>
            <td className="px-3">
              <StatusBadge status={row.status} />
            </td>
            <td className="px-3 text-body whitespace-nowrap max-lg:hidden">
              {row.phone ? (
                <bdi dir="ltr">{row.phone}</bdi>
              ) : (
                <span className="text-fg-secondary">—</span>
              )}
            </td>
            <td className="px-3 text-body">{t.openOpportunities(row.openCount)}</td>
            <td className="px-3 text-small text-fg-secondary">{lastActivityLabel(row)}</td>
            <td className="pe-3 text-fg-secondary">
              <ChevronRight className="size-4 rtl:-scale-x-100" strokeWidth={1.75} aria-hidden />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Liste simple sur mobile. */
function ContactsList({ rows }: { rows: Row[] }) {
  return (
    <ul className="overflow-hidden rounded-lg border border-border bg-surface md:hidden">
      {rows.map((row) => (
        <li key={row.id} className="border-b border-border last:border-b-0">
          <Link
            to={`/contacts/${row.id}`}
            className="flex min-h-14 items-center gap-3 px-3 py-2.5 active:bg-muted"
          >
            <Avatar name={row.name} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-body-strong text-fg">{row.name}</span>
              <span className="block truncate text-small text-fg-secondary">
                {[row.company, lastActivityLabel(row)].filter(Boolean).join(' · ')}
              </span>
            </span>
            <StatusBadge status={row.status} />
          </Link>
        </li>
      ))}
    </ul>
  )
}

function ListSkeleton() {
  return (
    <div role="status" aria-label={texts.common.loading} className="flex flex-col">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex h-12 items-center gap-3 border-b border-border px-3">
          <Skeleton className="size-7 rounded-full" />
          <Skeleton className="h-3 w-40" />
          <Skeleton className="ms-auto h-3 w-20" />
        </div>
      ))}
    </div>
  )
}

import { Download, FileUp } from 'lucide-react'
import { useId, useMemo, useState, type ChangeEvent } from 'react'
import { toast } from 'sonner'

import { FormDialog } from '@/components/FormDialog'
import { Button } from '@/components/ui/button'
import { NativeSelect } from '@/components/ui/select'
import {
  CONTACT_FIELDS,
  guessMapping,
  parseCsv,
  planImport,
  templateCsv,
  type ColumnMapping,
  type ContactField,
} from '@/domain/csv'
import { usePreferences } from '@/features/settings/hooks'
import { texts } from '@/i18n'
import { errorMessage } from '@/lib/errors'

import { useContacts, useImportContacts } from './hooks'

const t = texts.importCsv

type Parsed = { fileName: string; headers: string[]; rows: string[][] }

/** Contacts → Importer (docs/SPEC_V2.md §3.4). */
export function ImportContactsDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={t.title} description={t.subtitle}>
      {open && <ImportFlow onDone={() => onOpenChange(false)} />}
    </FormDialog>
  )
}

function downloadTemplate() {
  const blob = new Blob(['\uFEFF' + templateCsv(texts.csv.headers, texts.csv.sample)], {
    type: 'text/csv;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = t.templateFile
  link.click()
  URL.revokeObjectURL(url)
}

function ImportFlow({ onDone }: { onDone: () => void }) {
  const inputId = useId()
  const [parsed, setParsed] = useState<Parsed | null>(null)
  const [mapping, setMapping] = useState<ColumnMapping>({})
  const [error, setError] = useState<string>()

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const [headers, ...rows] = parseCsv(await file.text())
      if (!headers || rows.length === 0) {
        setError(t.empty)
        return
      }
      setError(undefined)
      setParsed({ fileName: file.name, headers, rows })
      setMapping(guessMapping(headers))
    } catch {
      setError(t.unreadable)
    }
  }

  if (parsed) {
    return (
      <MappingStep
        parsed={parsed}
        mapping={mapping}
        onMappingChange={setMapping}
        onBack={() => setParsed(null)}
        onDone={onDone}
      />
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-start gap-2 rounded-md border border-dashed border-border-strong p-5">
        <label htmlFor={inputId} className="text-body-strong text-fg">
          {t.file}
        </label>
        <input
          id={inputId}
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => void onFile(e)}
          className="text-small text-fg-secondary file:me-3 file:cursor-pointer file:rounded-md file:border file:border-border file:bg-surface file:px-3 file:py-1.5 file:text-body-strong file:text-fg hover:file:bg-muted"
        />
        {error && <p className="text-small text-danger">{error}</p>}
      </div>
      <Button variant="ghost" size="sm" className="self-start" onClick={downloadTemplate}>
        <Download strokeWidth={1.75} aria-hidden />
        {t.template}
      </Button>
    </div>
  )
}

function MappingStep({
  parsed,
  mapping,
  onMappingChange,
  onBack,
  onDone,
}: {
  parsed: Parsed
  mapping: ColumnMapping
  onMappingChange: (m: ColumnMapping) => void
  onBack: () => void
  onDone: () => void
}) {
  const { countryCode } = usePreferences()
  const contacts = useContacts()
  const importer = useImportContacts()
  const [showError, setShowError] = useState(false)

  const plan = useMemo(
    () =>
      planImport({
        rows: parsed.rows,
        mapping,
        existing: contacts.data ?? [],
        countryCode,
      }),
    [parsed.rows, mapping, contacts.data, countryCode],
  )
  const hasName = mapping.name !== undefined

  const setField = (field: ContactField, value: string) => {
    const rest = Object.fromEntries(
      Object.entries(mapping).filter(([key]) => key !== field),
    ) as ColumnMapping
    onMappingChange(value === '' ? rest : { ...rest, [field]: Number(value) })
  }

  const submit = () => {
    if (!hasName) {
      setShowError(true)
      return
    }
    importer.mutate(plan.contacts, {
      onSuccess: (count) => {
        toast(t.done(count))
        onDone()
      },
      onError: (err) => toast.error(errorMessage(err)),
    })
  }

  const notes = [
    plan.skipped > 0 && t.skipped(plan.skipped),
    plan.duplicates > 0 && t.duplicates(plan.duplicates),
    plan.overLimit > 0 && t.overLimit(plan.overLimit),
  ].filter(Boolean)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 text-small text-fg-secondary">
        <FileUp className="size-4" strokeWidth={1.75} aria-hidden />
        <span className="truncate">{parsed.fileName}</span>
        <Button variant="ghost" size="sm" className="ms-auto" onClick={onBack}>
          {t.back}
        </Button>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-body-strong text-fg">{t.mapping}</legend>
        <p className="text-small text-fg-secondary">{t.mappingHelp}</p>
        <div className="grid gap-x-4 gap-y-2 md:grid-cols-2">
          {CONTACT_FIELDS.map((field) => {
            const id = `import-${field}`
            return (
              <div key={field} className="flex flex-col gap-1">
                <label htmlFor={id} className="text-small text-fg">
                  {t.fields[field]}
                </label>
                <NativeSelect
                  id={id}
                  value={mapping[field] ?? ''}
                  aria-invalid={field === 'name' && showError && !hasName ? true : undefined}
                  onChange={(e) => setField(field, e.target.value)}
                >
                  <option value="">{t.ignore}</option>
                  {parsed.headers.map((header, index) => (
                    <option key={index} value={index}>
                      {header || `#${index + 1}`}
                    </option>
                  ))}
                </NativeSelect>
                {field === 'name' && showError && !hasName && (
                  <p className="text-small text-danger">{t.nameRequired}</p>
                )}
              </div>
            )
          })}
        </div>
      </fieldset>

      <div>
        <p className="mb-2 text-body-strong text-fg">{t.preview}</p>
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-start text-small">
            <thead className="bg-muted text-fg-secondary">
              <tr>
                {CONTACT_FIELDS.filter((f) => mapping[f] !== undefined).map((f) => (
                  <th key={f} className="px-3 py-2 font-medium whitespace-nowrap">
                    {t.fields[f].replace(' *', '')}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {parsed.rows.slice(0, 5).map((row, i) => (
                <tr key={i}>
                  {CONTACT_FIELDS.filter((f) => mapping[f] !== undefined).map((f) => (
                    <td key={f} className="max-w-48 truncate px-3 py-2 text-fg">
                      {row[mapping[f] as number] ?? ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-md bg-muted p-3 text-small" role="status">
        <p className="text-body-strong text-fg">{t.summary(hasName ? plan.contacts.length : 0)}</p>
        {hasName && notes.length > 0 && <p className="text-fg-secondary">{notes.join(' · ')}</p>}
      </div>

      <div className="flex justify-end">
        <Button
          onClick={submit}
          loading={importer.isPending}
          loadingText={t.importing}
          disabled={hasName && plan.contacts.length === 0}
        >
          {t.submit(hasName ? plan.contacts.length : 0)}
        </Button>
      </div>
    </div>
  )
}

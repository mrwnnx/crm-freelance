import { Plus, X } from 'lucide-react'
import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'

import { Avatar } from '@/components/Avatar'
import type { FieldControlProps } from '@/components/Field'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { matchesContactSearch, normalizeText } from '@/domain/contacts'
import { texts } from '@/i18n'
import { cn } from '@/lib/utils'
import type { Contact } from '@/types/database'

export type ContactChoice = { kind: 'existing'; contact: Contact } | { kind: 'new'; name: string }

type Option = { key: string; choice: ContactChoice }

const MAX_RESULTS = 6
const t = texts.opportunities.form

/**
 * Champ « Contact » : recherche dans les contacts existants, ou création à la
 * volée (« Créer le contact « … » »). Motif ARIA combobox + listbox.
 */
export function ContactPicker({
  contacts,
  value,
  onChange,
  fieldProps,
}: {
  contacts: Contact[]
  value: ContactChoice | null
  onChange: (value: ContactChoice | null) => void
  fieldProps: FieldControlProps
}) {
  const listId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const options = useMemo<Option[]>(() => {
    const q = query.trim()
    if (!q) return []
    const matches = contacts
      .filter((c) => matchesContactSearch(c, q))
      .slice(0, MAX_RESULTS)
      .map((c) => ({ key: c.id, choice: { kind: 'existing' as const, contact: c } }))
    const exact = contacts.some((c) => normalizeText(c.name) === normalizeText(q))
    return exact ? matches : [...matches, { key: 'new', choice: { kind: 'new', name: q } }]
  }, [contacts, query])

  const choose = (choice: ContactChoice) => {
    onChange(choice)
    setQuery('')
    setOpen(false)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' && options.length) {
      event.preventDefault()
      setOpen(true)
      setActive((i) => (i + 1) % options.length)
    } else if (event.key === 'ArrowUp' && options.length) {
      event.preventDefault()
      setActive((i) => (i - 1 + options.length) % options.length)
    } else if (event.key === 'Enter' && open && options[active]) {
      event.preventDefault()
      choose(options[active].choice)
    } else if (event.key === 'Escape' && open) {
      event.stopPropagation()
      setOpen(false)
    }
  }

  if (value) {
    const name = value.kind === 'existing' ? value.contact.name : value.name
    const detail = value.kind === 'existing' ? value.contact.company : t.newContactHint
    return (
      <div className="flex min-h-[38px] items-center gap-3 rounded-md border border-border bg-surface px-3 py-1.5">
        <Avatar name={name} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body-strong text-fg" id={fieldProps.id}>
            {name}
          </span>
          {detail && <span className="block truncate text-small text-fg-secondary">{detail}</span>}
        </span>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t.changeContact}
          onClick={() => {
            onChange(null)
            requestAnimationFrame(() => inputRef.current?.focus())
          }}
        >
          <X strokeWidth={1.75} aria-hidden />
        </Button>
      </div>
    )
  }

  const showList = open && query.trim().length > 0
  const activeOption = showList ? options[active] : undefined

  return (
    <div className="relative">
      <Input
        {...fieldProps}
        ref={inputRef}
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={activeOption ? `${listId}-${activeOption.key}` : undefined}
        autoComplete="off"
        placeholder={t.contactPlaceholder}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setActive(0)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label={texts.opportunities.form.contact}
          className="mt-1 flex flex-col gap-0.5 rounded-md border border-border bg-surface p-1 shadow-menu"
        >
          {options.map((option, index) => {
            const { choice } = option
            return (
              <li
                key={option.key}
                id={`${listId}-${option.key}`}
                role="option"
                aria-selected={index === active}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(choice)}
                className={cn(
                  'flex min-h-11 cursor-pointer items-center gap-3 rounded-sm px-2 py-1.5',
                  index === active && 'bg-muted',
                )}
              >
                {choice.kind === 'existing' ? (
                  <>
                    <Avatar name={choice.contact.name} />
                    <span className="min-w-0">
                      <span className="block truncate text-body text-fg">
                        {choice.contact.name}
                      </span>
                      {choice.contact.company && (
                        <span className="block truncate text-small text-fg-secondary">
                          {choice.contact.company}
                        </span>
                      )}
                    </span>
                  </>
                ) : (
                  <>
                    <Plus className="size-4 text-fg" strokeWidth={2} aria-hidden />
                    <span className="text-body text-fg">{t.createContact(choice.name)}</span>
                  </>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

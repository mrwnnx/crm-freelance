import { Search, X } from 'lucide-react'
import type * as React from 'react'

import { Input } from '@/components/ui/input'
import { texts } from '@/i18n'
import { cn } from '@/lib/utils'

export function SearchInput({
  value,
  onValueChange,
  className,
  ...props
}: Omit<React.ComponentProps<'input'>, 'value' | 'onChange'> & {
  value: string
  onValueChange: (value: string) => void
}) {
  return (
    <div className={cn('relative', className)}>
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-secondary"
        strokeWidth={1.75}
        aria-hidden
      />
      <Input
        type="search"
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        className="pr-9 pl-9 [&::-webkit-search-cancel-button]:hidden"
        {...props}
      />
      {value && (
        <button
          type="button"
          aria-label={texts.contacts.noResults.clear}
          onClick={() => onValueChange('')}
          className="touch-target absolute top-1/2 right-2 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm text-fg-secondary hover:text-fg"
        >
          <X className="size-3.5" strokeWidth={2} aria-hidden />
        </button>
      )}
    </div>
  )
}

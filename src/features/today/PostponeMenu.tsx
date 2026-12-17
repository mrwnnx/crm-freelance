import { CalendarDays, Check } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { toast } from 'sonner'

import { Field } from '@/components/Field'
import { FormDialog } from '@/components/FormDialog'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { addDays, todayString } from '@/domain/followUp'
import { usePostponeFollowUp } from '@/features/opportunities/hooks'
import { usePreferences } from '@/features/settings/hooks'
import { texts } from '@/i18n'
import { errorMessage } from '@/lib/errors'
import { formatDayMonth, formatShortDate } from '@/lib/format'

const t = texts.postpone

/** Menu « Reporter » (capture 13) : change seulement la date de relance. */
export function PostponeMenu({
  opportunityId,
  title,
  trigger,
}: {
  opportunityId: string
  title: string
  /** Bouton déclencheur (le libellé et la taille dépendent de l'écran). */
  trigger: ReactNode
}) {
  const { followUpDays } = usePreferences()
  const postpone = usePostponeFollowUp()
  const [picking, setPicking] = useState(false)
  const today = todayString()

  const options = [
    { label: t.tomorrow, date: addDays(today, 1) },
    { label: t.inDays(followUpDays), date: addDays(today, followUpDays) },
    { label: t.inWeek, date: addDays(today, 7) },
  ].filter((o, i, all) => all.findIndex((x) => x.date === o.date) === i)

  const apply = (date: string, onDone?: () => void) =>
    postpone.mutate(
      { id: opportunityId, date },
      {
        onSuccess: () => {
          toast(t.done(formatDayMonth(date)))
          onDone?.()
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    )

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          {options.map((o) => (
            <DropdownMenuItem key={o.date} onSelect={() => apply(o.date)}>
              <span className="flex-1">{o.label}</span>
              <span className="text-small text-fg-secondary">{formatShortDate(o.date)}</span>
            </DropdownMenuItem>
          ))}
          <DropdownMenuItem onSelect={() => setPicking(true)}>
            <span className="flex-1">{t.pick}</span>
            <CalendarDays className="text-fg-secondary" aria-hidden />
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <p className="px-2 py-1 text-caption text-fg-secondary">{t.hint}</p>
        </DropdownMenuContent>
      </DropdownMenu>
      <PickDateDialog
        open={picking}
        onOpenChange={setPicking}
        title={title}
        pending={postpone.isPending}
        onPick={(date) => apply(date, () => setPicking(false))}
      />
    </>
  )
}

function PickDateDialog({
  open,
  onOpenChange,
  title,
  pending,
  onPick,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  pending: boolean
  onPick: (date: string) => void
}) {
  const formId = useId()
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t.pickTitle}
      description={title}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            {texts.common.cancel}
          </Button>
          <Button type="submit" form={formId} loading={pending}>
            <Check strokeWidth={2} aria-hidden />
            {texts.common.save}
          </Button>
        </>
      }
    >
      {open && <PickDateForm formId={formId} onPick={onPick} />}
    </FormDialog>
  )
}

function PickDateForm({ formId, onPick }: { formId: string; onPick: (date: string) => void }) {
  const today = todayString()
  const [date, setDate] = useState(addDays(today, 1))
  return (
    <form
      id={formId}
      onSubmit={(e) => {
        e.preventDefault()
        if (date) onPick(date)
      }}
    >
      <Field label={t.pickLabel}>
        {(p) => (
          <Input
            {...p}
            type="date"
            min={today}
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        )}
      </Field>
    </form>
  )
}

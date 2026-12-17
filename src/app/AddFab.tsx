import { Briefcase, Plus, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'

import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { ContactFormDialog } from '@/features/contacts/ContactFormDialog'
import { OpportunityFormDialog } from '@/features/opportunities/OpportunityFormDialog'
import { texts } from '@/i18n'
import { cn } from '@/lib/utils'

/** Bouton flottant « + » noir 56 px en bas à droite, mobile uniquement. */
export function AddFab({ className }: { className?: string }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [creating, setCreating] = useState<'contact' | 'opportunity' | null>(null)

  const choose = (what: 'contact' | 'opportunity') => {
    setOpen(false)
    setCreating(what)
  }

  return (
    <>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          aria-label={texts.nav.add}
          className={cn(
            'fixed right-4 bottom-[calc(64px+16px+env(safe-area-inset-bottom))] z-40 flex size-14 cursor-pointer items-center justify-center rounded-full bg-accent text-on-accent shadow-dialog transition-transform hover:bg-accent-hover active:scale-95',
            className,
          )}
        >
          <Plus className="size-6" strokeWidth={2} aria-hidden />
        </SheetTrigger>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>{texts.nav.addTitle}</SheetTitle>
            <SheetDescription>{texts.nav.addSubtitle}</SheetDescription>
          </SheetHeader>
          <SheetBody className="gap-2">
            <FabChoice
              icon={UserPlus}
              label={texts.nav.newContact}
              onClick={() => choose('contact')}
            />
            <FabChoice
              icon={Briefcase}
              label={texts.nav.newOpportunity}
              onClick={() => choose('opportunity')}
            />
          </SheetBody>
        </SheetContent>
      </Sheet>
      <ContactFormDialog
        open={creating === 'contact'}
        onOpenChange={(o) => setCreating(o ? 'contact' : null)}
        onSaved={(c) => navigate(`/contacts/${c.id}`)}
      />
      <OpportunityFormDialog
        open={creating === 'opportunity'}
        onOpenChange={(o) => setCreating(o ? 'opportunity' : null)}
        onCreated={(opp) => navigate(`/opportunites/${opp.id}`)}
      />
    </>
  )
}

function FabChoice({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof Plus
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-border bg-surface px-4 text-left text-body-strong text-fg hover:bg-muted"
    >
      <Icon className="size-[18px] text-fg-secondary" strokeWidth={1.75} aria-hidden />
      {label}
    </button>
  )
}

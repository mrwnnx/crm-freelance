import { Briefcase, Plus, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { fr } from '@/i18n/fr'
import { cn } from '@/lib/utils'

/** Bouton flottant « + » noir 56 px en bas à droite, mobile uniquement. */
export function AddFab({ className }: { className?: string }) {
  const [open, setOpen] = useState(false)

  // Les fenêtres de création arrivent en phases 3 et 4.
  const choose = () => {
    setOpen(false)
    toast(fr.common.comingSoon)
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label={fr.nav.add}
        className={cn(
          'fixed right-4 bottom-[calc(64px+16px+env(safe-area-inset-bottom))] z-40 flex size-14 cursor-pointer items-center justify-center rounded-full bg-accent text-on-accent shadow-dialog transition-transform hover:bg-accent-hover active:scale-95',
          className,
        )}
      >
        <Plus className="size-6" strokeWidth={2} aria-hidden />
      </SheetTrigger>
      <SheetContent side="bottom">
        <SheetHeader>
          <SheetTitle>{fr.nav.addTitle}</SheetTitle>
          <SheetDescription>{fr.nav.addSubtitle}</SheetDescription>
        </SheetHeader>
        <SheetBody className="gap-2">
          <FabChoice icon={UserPlus} label={fr.nav.newContact} onClick={choose} />
          <FabChoice icon={Briefcase} label={fr.nav.newOpportunity} onClick={choose} />
        </SheetBody>
      </SheetContent>
    </Sheet>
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

import { BellRing, Download, Share } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { installPlatform } from '@/domain/reminders'
import { texts } from '@/i18n'
import {
  isStandalone,
  notificationPermission,
  promptInstall,
  reminderStorage,
  requestNotificationPermission,
  useCanInstall,
} from '@/lib/pwa'
import { cn } from '@/lib/utils'

const t = texts.pwa

/** Réglages → Appli et rappels : installation + rappel du jour. */
export function AppSection() {
  const [platform] = useState(() =>
    installPlatform({
      userAgent: navigator.userAgent,
      standalone: isStandalone(),
      maxTouchPoints: navigator.maxTouchPoints,
    }),
  )
  return (
    <section
      aria-labelledby="settings-app"
      className="rounded-lg border border-border bg-surface p-5 max-md:p-4"
    >
      <h2 id="settings-app" className="mb-4 text-title-2 text-fg">
        {t.title}
      </h2>
      <div className="flex flex-col gap-5">
        {platform !== 'installed' && <InstallCard platform={platform} />}
        <ReminderSwitch />
      </div>
    </section>
  )
}

function InstallCard({ platform }: { platform: 'ios' | 'other' }) {
  const canInstall = useCanInstall()
  const [installing, setInstalling] = useState(false)

  const install = async () => {
    setInstalling(true)
    try {
      if (await promptInstall()) toast(t.installed)
    } finally {
      setInstalling(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-body-strong text-fg">{t.installTitle}</h3>
      <p className="text-small text-fg-secondary">{t.installHelp}</p>
      {platform === 'ios' ? (
        <ol className="mt-1 flex list-decimal flex-col gap-1 ps-5 text-body text-fg">
          {t.iosSteps.map((step, i) => (
            <li key={step}>
              {step}
              {i === 1 && (
                <Share
                  className="ms-1 inline size-4 align-text-bottom text-fg-secondary"
                  strokeWidth={1.75}
                  aria-hidden
                />
              )}
            </li>
          ))}
        </ol>
      ) : canInstall ? (
        <div>
          <Button onClick={() => void install()} loading={installing}>
            <Download strokeWidth={1.75} aria-hidden />
            {t.install}
          </Button>
        </div>
      ) : (
        <p className="text-body text-fg">{t.otherHelp}</p>
      )}
    </div>
  )
}

function ReminderSwitch() {
  const [permission, setPermission] = useState(notificationPermission)
  const [enabled, setEnabled] = useState(
    () => reminderStorage.enabled() && notificationPermission() === 'granted',
  )
  const unsupported = permission === 'unsupported'

  const toggle = async () => {
    if (enabled) {
      reminderStorage.setEnabled(false)
      setEnabled(false)
      toast(t.reminderOff)
      return
    }
    const result = await requestNotificationPermission()
    setPermission(result)
    if (result === 'granted') {
      reminderStorage.setEnabled(true)
      setEnabled(true)
      toast(t.reminderOn)
    } else {
      toast.error(t.reminderDenied)
    }
  }

  return (
    <div className="flex flex-col gap-2 border-t border-border pt-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 id="reminder-label" className="flex items-center gap-1.5 text-body-strong text-fg">
            <BellRing className="size-4" strokeWidth={1.75} aria-hidden />
            {t.reminderTitle}
          </h3>
          <p id="reminder-help" className="mt-1 text-small text-fg-secondary">
            {t.reminderHelp}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-labelledby="reminder-label"
          aria-describedby="reminder-help"
          disabled={unsupported}
          onClick={() => void toggle()}
          className={cn(
            'touch-target relative inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full transition-colors',
            'disabled:cursor-not-allowed disabled:opacity-40',
            enabled ? 'bg-accent' : 'bg-border-strong',
          )}
        >
          <span
            aria-hidden
            className={cn(
              'inline-block size-5 rounded-full bg-surface shadow-sm transition-transform',
              enabled
                ? 'translate-x-[18px] rtl:-translate-x-[18px]'
                : 'translate-x-0.5 rtl:-translate-x-0.5',
            )}
          />
        </button>
      </div>
      {unsupported ? (
        <p className="text-small text-fg-secondary">{t.reminderUnsupported}</p>
      ) : permission === 'denied' ? (
        <p className="text-small text-danger">{t.reminderDenied}</p>
      ) : null}
      <p className="text-small text-fg-secondary">{t.badgeHelp}</p>
    </div>
  )
}

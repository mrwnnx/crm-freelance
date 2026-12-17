import { useEffect } from 'react'

import { todayString } from '@/domain/followUp'
import { shouldShowDailyReminder } from '@/domain/reminders'
import { groupFollowUps } from '@/domain/today'
import { useOpportunities } from '@/features/opportunities/hooks'
import { useStages } from '@/features/pipeline/hooks'
import { texts } from '@/i18n'
import { notificationPermission, reminderStorage, setAppBadge, showNotification } from '@/lib/pwa'

/** Pastille sur l'icône + rappel du jour à l'ouverture (docs/SPEC_V2.md §3.2). */
export function useAppReminders() {
  const opportunities = useOpportunities()
  const stages = useStages()
  const ready = Boolean(opportunities.data && stages.data)
  const today = todayString()
  const groups =
    opportunities.data && stages.data
      ? groupFollowUps(opportunities.data, stages.data, today)
      : null
  const overdue = groups?.overdue.length ?? 0
  const dueToday = groups?.today.length ?? 0

  useEffect(() => {
    if (!ready) return
    setAppBadge(overdue)
    const show = shouldShowDailyReminder({
      enabled: reminderStorage.enabled(),
      permission: notificationPermission(),
      lastShown: reminderStorage.lastShown(),
      today,
      overdue,
      dueToday,
    })
    if (show) {
      reminderStorage.setLastShown(today)
      void showNotification(
        texts.pwa.notificationTitle,
        texts.pwa.notificationBody(overdue, dueToday),
      )
    }
  }, [ready, overdue, dueToday, today])
}

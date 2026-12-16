import {
  ArrowRightLeft,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  StickyNote,
  Video,
  type LucideIcon,
} from 'lucide-react'

import type { ActivityOutcome, ActivityType } from '@/types/database'

export const activityIcons: Record<ActivityType, LucideIcon> = {
  call: Phone,
  whatsapp: MessageCircle,
  email: Mail,
  meeting: Video,
  note: StickyNote,
  stage_change: ArrowRightLeft,
  created: Plus,
}

/** Types qu'on peut saisir à la main (les autres sont automatiques). */
export const MANUAL_TYPES = ['call', 'whatsapp', 'email', 'meeting', 'note'] as const
export type ManualActivityType = (typeof MANUAL_TYPES)[number]

export const OUTCOMES: ActivityOutcome[] = ['interested', 'no_answer', 'refused']

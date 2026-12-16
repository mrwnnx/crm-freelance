import type { Session } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { getSession, onAuthStateChange } from '@/data/auth'

import { AuthContext } from './authContext'

/** Suit la session Supabase. Vide le cache TanStack Query à la déconnexion ou au changement de compte. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const userIdRef = useRef<string | null>(null)

  useEffect(() => {
    let active = true

    const apply = (next: Session | null) => {
      const nextId = next?.user.id ?? null
      if (userIdRef.current && userIdRef.current !== nextId) queryClient.clear()
      userIdRef.current = nextId
      setSession(next)
      setLoading(false)
    }

    getSession()
      .then((s) => active && apply(s))
      .catch(() => active && apply(null))

    const unsubscribe = onAuthStateChange((_event, next) => {
      if (active) apply(next)
    })
    return () => {
      active = false
      unsubscribe()
    }
  }, [queryClient])

  const value = useMemo(
    () => ({ session, user: session?.user ?? null, loading }),
    [session, loading],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

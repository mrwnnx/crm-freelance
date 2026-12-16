import { useSyncExternalStore } from 'react'

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query)
      media.addEventListener('change', onChange)
      return () => media.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

/** ≥ 768 px : fenêtres centrées ; en dessous, feuilles qui montent du bas. */
export function useIsDesktop(): boolean {
  return useMediaQuery('(min-width: 768px)')
}

import { Navigate, Outlet, useLocation } from 'react-router'

import { FullPageLoader } from '@/components/Spinner'
import { isSpaceLoginEnabled } from '@/data/auth'
import { useAuth } from '@/features/auth/authContext'

type FromState = { from?: string } | null

/** Routes connectées : sinon redirection vers /connexion, avec retour à la page demandée. */
export function RequireAuth() {
  const { session, loading } = useAuth()
  const location = useLocation()
  if (loading) return <FullPageLoader />
  if (!session) {
    return (
      <Navigate
        to="/connexion"
        replace
        state={{ from: location.pathname + location.search + location.hash }}
      />
    )
  }
  return <Outlet />
}

/** Écrans réservés aux visiteurs (connexion, inscription…) : un utilisateur connecté repart vers l'app. */
export function PublicOnly() {
  const { session, loading } = useAuth()
  const location = useLocation()
  if (loading) return <FullPageLoader />
  if (session) {
    const from = (location.state as FromState)?.from
    return <Navigate to={from && from.startsWith('/') ? from : '/'} replace />
  }
  return <Outlet />
}

/** Écrans du compte par email : retirés dès que la connexion Space est configurée. */
export function EmailAccountOnly() {
  if (isSpaceLoginEnabled()) return <Navigate to="/connexion" replace />
  return <Outlet />
}

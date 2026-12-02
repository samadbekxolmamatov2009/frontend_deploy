import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useOrg } from '../context/OrgContext'
import { FullPageSpinner } from '../components/ui/FullPageSpinner'

export function ProtectedRoute() {
  const { user, loading } = useAuth()

  if (loading) return <FullPageSpinner />
  if (!user) return <Navigate to="/login" replace />
  return <Outlet />
}

// Redirects to onboarding until the user's organization exists.
export function RequireOrg() {
  const { hasOrganization, loading } = useOrg()

  if (loading) return <FullPageSpinner />
  if (!hasOrganization) return <Navigate to="/onboarding" replace />
  return <Outlet />
}

// Keeps a user who already finished onboarding out of the onboarding flow.
export function RequireNoOrg() {
  const { hasOrganization, loading } = useOrg()

  if (loading) return <FullPageSpinner />
  if (hasOrganization) return <Navigate to="/app" replace />
  return <Outlet />
}

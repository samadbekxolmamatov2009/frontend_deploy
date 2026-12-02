import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from './AuthContext'
import { PLAN_LIMITS } from '../lib/constants'

const OrgContext = createContext(null)

export function OrgProvider({ children }) {
  const { user } = useAuth()
  const [organization, setOrganization] = useState(null)
  const [role, setRole] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refresh = useCallback(async () => {
    if (!user) {
      setOrganization(null)
      setRole(null)
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const { data: membership, error: memberErr } = await supabase
      .from('organization_members')
      .select('role, organization:organizations(*)')
      .eq('user_id', user.id)
      .limit(1)
      .maybeSingle()

    if (memberErr) {
      setError(memberErr)
      setLoading(false)
      return
    }

    setOrganization(membership?.organization ?? null)
    setRole(membership?.role ?? null)
    setLoading(false)
  }, [user])

  useEffect(() => {
    refresh()
  }, [refresh])

  const limits = useMemo(() => PLAN_LIMITS[organization?.plan ?? 'free'], [organization])

  const value = useMemo(
    () => ({
      organization,
      role,
      loading,
      error,
      limits,
      hasOrganization: Boolean(organization),
      refresh,
    }),
    [organization, role, loading, error, limits, refresh]
  )

  return <OrgContext.Provider value={value}>{children}</OrgContext.Provider>
}

export function useOrg() {
  const ctx = useContext(OrgContext)
  if (!ctx) throw new Error('useOrg must be used within OrgProvider')
  return ctx
}

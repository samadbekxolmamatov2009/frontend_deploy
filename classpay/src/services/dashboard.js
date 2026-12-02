import { supabase } from '../lib/supabaseClient'
import { currentPeriod, monthsBetween, shiftPeriod } from '../lib/period'
import { getTodayAttendanceSummary } from './attendance'
import { ensurePeriodsForActiveStudents } from './payments'

export async function getDashboardStats(orgId) {
  const period = currentPeriod()
  await ensurePeriodsForActiveStudents(orgId, period)
  const todayIso = new Date().toISOString().slice(0, 10)
  const since30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

  const [
    { count: totalStudents },
    { count: activeStudents },
    { count: totalGroups },
    { data: currentPeriods },
    { data: attendance30 },
    todayAttendance,
  ] = await Promise.all([
    supabase.from('students').select('id', { count: 'exact', head: true }).eq('organization_id', orgId),
    supabase
      .from('students')
      .select('id', { count: 'exact', head: true })
      .eq('organization_id', orgId)
      .eq('status', 'active'),
    supabase
      .from('groups')
      .select('id', { count: 'exact', head: true })
      .eq('organization_id', orgId)
      .eq('status', 'active'),
    supabase.from('payment_periods').select('tuition_amount, amount_paid, status').eq('organization_id', orgId).eq('period', period),
    supabase.from('attendance').select('status').eq('organization_id', orgId).gte('date', since30).lte('date', todayIso),
    getTodayAttendanceSummary(orgId, todayIso),
  ])

  const collectedThisMonth = (currentPeriods ?? []).reduce((sum, p) => sum + Number(p.amount_paid), 0)
  const expectedThisMonth = (currentPeriods ?? []).reduce((sum, p) => sum + Number(p.tuition_amount), 0)
  const outstanding = Math.max(expectedThisMonth - collectedThisMonth, 0)

  const attendanceRows = attendance30 ?? []
  const presentCount = attendanceRows.filter((r) => r.status === 'present' || r.status === 'late').length
  const attendanceRate = attendanceRows.length ? Math.round((presentCount / attendanceRows.length) * 100) : 0

  return {
    totalStudents: totalStudents ?? 0,
    activeStudents: activeStudents ?? 0,
    totalGroups: totalGroups ?? 0,
    collectedThisMonth,
    expectedThisMonth,
    outstanding,
    attendanceRate,
    todayAttendance,
  }
}

export async function getMonthlyRevenueSeries(orgId, months = 6) {
  const end = currentPeriod()
  const start = shiftPeriod(end, -(months - 1))
  const periods = monthsBetween(start, end)

  const { data, error } = await supabase
    .from('payment_periods')
    .select('period, amount_paid')
    .eq('organization_id', orgId)
    .in('period', periods)

  if (error) throw error

  const totals = Object.fromEntries(periods.map((p) => [p, 0]))
  for (const row of data) {
    totals[row.period] = (totals[row.period] ?? 0) + Number(row.amount_paid)
  }

  return periods.map((p) => ({ period: p, revenue: totals[p] }))
}

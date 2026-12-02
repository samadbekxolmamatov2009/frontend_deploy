import { supabase } from '../lib/supabaseClient'
import { monthsBetween } from '../lib/period'

export async function getCollectionReport(orgId, startPeriod, endPeriod) {
  const periods = monthsBetween(startPeriod, endPeriod)
  const { data, error } = await supabase
    .from('payment_periods')
    .select('period, tuition_amount, amount_paid, status')
    .eq('organization_id', orgId)
    .in('period', periods)
  if (error) throw error

  const byPeriod = periods.map((period) => {
    const rows = data.filter((r) => r.period === period)
    const expected = rows.reduce((s, r) => s + Number(r.tuition_amount), 0)
    const collected = rows.reduce((s, r) => s + Number(r.amount_paid), 0)
    return {
      period,
      expected,
      collected,
      outstanding: Math.max(expected - collected, 0),
      collectionRate: expected ? Math.round((collected / expected) * 100) : 0,
    }
  })

  return byPeriod
}

export async function getRevenueByGroup(orgId, startDate, endDate) {
  const { data, error } = await supabase
    .from('payments')
    .select('amount, payment_date, students(id, group_students(group_id, groups(id, name)))')
    .eq('organization_id', orgId)
    .gte('payment_date', startDate)
    .lte('payment_date', endDate)
  if (error) throw error

  const totals = new Map()
  for (const payment of data) {
    const groups = payment.students?.group_students ?? []
    if (groups.length === 0) {
      totals.set('Unassigned', (totals.get('Unassigned') ?? 0) + Number(payment.amount))
      continue
    }
    for (const gs of groups) {
      const name = gs.groups?.name ?? 'Unassigned'
      totals.set(name, (totals.get(name) ?? 0) + Number(payment.amount))
    }
  }

  return Array.from(totals.entries()).map(([name, total]) => ({ name, total }))
}

export async function getRevenueByMethod(orgId, startDate, endDate) {
  const { data, error } = await supabase
    .from('payments')
    .select('amount, payment_method')
    .eq('organization_id', orgId)
    .gte('payment_date', startDate)
    .lte('payment_date', endDate)
  if (error) throw error

  const totals = {}
  for (const row of data) {
    totals[row.payment_method] = (totals[row.payment_method] ?? 0) + Number(row.amount)
  }
  return Object.entries(totals).map(([method, total]) => ({ method, total }))
}

export async function getPaymentsForExport(orgId, startDate, endDate) {
  const { data, error } = await supabase
    .from('payments')
    .select('payment_date, amount, payment_method, note, students(full_name), payment_periods(period)')
    .eq('organization_id', orgId)
    .gte('payment_date', startDate)
    .lte('payment_date', endDate)
    .order('payment_date', { ascending: false })
  if (error) throw error
  return data
}

export async function getAttendanceForExport(orgId, startDate, endDate) {
  const { data, error } = await supabase
    .from('attendance')
    .select('date, status, students(full_name), groups(name)')
    .eq('organization_id', orgId)
    .gte('date', startDate)
    .lte('date', endDate)
    .order('date', { ascending: false })
  if (error) throw error
  return data
}

export function toCsv(rows, columns) {
  const escape = (value) => {
    const str = value === null || value === undefined ? '' : String(value)
    if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`
    return str
  }
  const header = columns.map((c) => escape(c.label)).join(',')
  const body = rows.map((row) => columns.map((c) => escape(c.get(row))).join(',')).join('\n')
  return `${header}\n${body}`
}

export function downloadCsv(filename, csvContent) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

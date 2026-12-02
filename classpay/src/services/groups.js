import { supabase } from '../lib/supabaseClient'
import { ensurePeriodsForActiveStudents } from './payments'

export async function listGroups(orgId, { status = 'active' } = {}) {
  let query = supabase
    .from('groups')
    .select('*, group_students(count)')
    .eq('organization_id', orgId)

  if (status !== 'all') query = query.eq('status', status)

  const { data, error } = await query.order('created_at', { ascending: false })
  if (error) throw error
  return data.map((g) => ({ ...g, studentCount: g.group_students?.[0]?.count ?? 0 }))
}

export async function getGroup(groupId) {
  const { data, error } = await supabase
    .from('groups')
    .select('*, group_students(student_id, students(id, full_name, phone, monthly_tuition, status))')
    .eq('id', groupId)
    .single()
  if (error) throw error
  return data
}

export async function createGroup(orgId, payload) {
  const { data, error } = await supabase
    .from('groups')
    .insert({ ...payload, organization_id: orgId })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateGroup(groupId, payload) {
  const { data, error } = await supabase.from('groups').update(payload).eq('id', groupId).select().single()
  if (error) throw error
  return data
}

export async function archiveGroup(groupId, archived = true) {
  const { data, error } = await supabase
    .from('groups')
    .update({ status: archived ? 'archived' : 'active' })
    .eq('id', groupId)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function countActiveGroups(orgId) {
  const { count, error } = await supabase
    .from('groups')
    .select('id', { count: 'exact', head: true })
    .eq('organization_id', orgId)
    .eq('status', 'active')
  if (error) throw error
  return count ?? 0
}

export async function getGroupRevenue(orgId, groupId, period) {
  await ensurePeriodsForActiveStudents(orgId, period)
  const { data: members, error: memberErr } = await supabase
    .from('group_students')
    .select('student_id')
    .eq('group_id', groupId)

  if (memberErr) throw memberErr
  const studentIds = members.map((m) => m.student_id)
  if (studentIds.length === 0) return { expected: 0, collected: 0, outstanding: 0 }

  const { data: periods, error } = await supabase
    .from('payment_periods')
    .select('tuition_amount, amount_paid')
    .eq('organization_id', orgId)
    .eq('period', period)
    .in('student_id', studentIds)

  if (error) throw error

  const expected = periods.reduce((sum, p) => sum + Number(p.tuition_amount), 0)
  const collected = periods.reduce((sum, p) => sum + Number(p.amount_paid), 0)
  return { expected, collected, outstanding: Math.max(expected - collected, 0) }
}

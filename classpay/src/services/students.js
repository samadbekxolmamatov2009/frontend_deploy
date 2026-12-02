import { supabase } from '../lib/supabaseClient'
import { currentPeriod } from '../lib/period'

const PAGE_SIZE = 20
const FETCH_CAP = 1000

// Student rosters stay well under FETCH_CAP even on the Pro plan (300 active
// students), so filtering/pagination is done in memory after one fetch.
export async function listStudents(
  orgId,
  { search = '', groupId = 'all', status = 'active', paymentStatus = 'all', page = 0, pageSize = PAGE_SIZE } = {}
) {
  let query = supabase
    .from('students')
    .select('*, group_students(group_id, groups(id, name))')
    .eq('organization_id', orgId)

  if (status !== 'all') query = query.eq('status', status)

  const { data, error } = await query.order('created_at', { ascending: false }).limit(FETCH_CAP)
  if (error) throw error

  let rows = data
  if (search) {
    const needle = search.trim().toLowerCase()
    rows = rows.filter((s) => s.full_name.toLowerCase().includes(needle) || (s.phone ?? '').includes(needle))
  }
  if (groupId !== 'all') {
    rows = rows.filter((s) => s.group_students?.some((gs) => gs.group_id === groupId))
  }

  if (paymentStatus !== 'all') {
    const period = currentPeriod()
    const ids = rows.map((s) => s.id)
    const statusMap = await getPaymentStatusMap(orgId, period, ids)
    rows = rows.filter((s) => (statusMap[s.id] ?? 'unpaid') === paymentStatus)
  }

  const count = rows.length
  const start = page * pageSize
  return { rows: rows.slice(start, start + pageSize), count, pageSize }
}

export async function getPaymentStatusMap(orgId, period, studentIds = null) {
  let query = supabase
    .from('payment_periods')
    .select('student_id, status, amount_paid, tuition_amount')
    .eq('organization_id', orgId)
    .eq('period', period)

  if (studentIds) query = query.in('student_id', studentIds)

  const { data, error } = await query
  if (error) throw error

  const map = {}
  for (const row of data) {
    map[row.student_id] = row.status
  }
  return map
}

export async function getStudent(studentId) {
  const { data, error } = await supabase
    .from('students')
    .select('*, group_students(group_id, groups(id, name, monthly_tuition, teacher_name, subject))')
    .eq('id', studentId)
    .single()
  if (error) throw error
  return data
}

export async function createStudent(orgId, payload) {
  const { groupId, ...rest } = payload
  const { data, error } = await supabase
    .from('students')
    .insert({ ...rest, organization_id: orgId })
    .select()
    .single()
  if (error) throw error

  if (groupId) {
    await assignStudentToGroup(orgId, data.id, groupId)
  }
  return data
}

export async function updateStudent(studentId, payload) {
  const { groupId, ...rest } = payload
  const { data, error } = await supabase
    .from('students')
    .update(rest)
    .eq('id', studentId)
    .select()
    .single()
  if (error) throw error

  if (groupId !== undefined) {
    await supabase.from('group_students').delete().eq('student_id', studentId)
    if (groupId) {
      await assignStudentToGroup(data.organization_id, studentId, groupId)
    }
  }
  return data
}

export async function archiveStudent(studentId, archived = true) {
  const { data, error } = await supabase
    .from('students')
    .update({ status: archived ? 'archived' : 'active' })
    .eq('id', studentId)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function assignStudentToGroup(orgId, studentId, groupId) {
  const { error } = await supabase
    .from('group_students')
    .upsert({ organization_id: orgId, student_id: studentId, group_id: groupId }, { onConflict: 'group_id,student_id' })
  if (error) throw error
}

export async function removeStudentFromGroup(studentId, groupId) {
  const { error } = await supabase
    .from('group_students')
    .delete()
    .eq('student_id', studentId)
    .eq('group_id', groupId)
  if (error) throw error
}

export async function countActiveStudents(orgId) {
  const { count, error } = await supabase
    .from('students')
    .select('id', { count: 'exact', head: true })
    .eq('organization_id', orgId)
    .eq('status', 'active')
  if (error) throw error
  return count ?? 0
}

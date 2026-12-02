import { supabase } from '../lib/supabaseClient'

export async function getAttendanceForGroupDate(orgId, groupId, date) {
  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .eq('organization_id', orgId)
    .eq('group_id', groupId)
    .eq('date', date)
  if (error) throw error
  return data
}

export async function saveAttendance(orgId, groupId, date, records) {
  // records: [{ studentId, status }]
  const userId = (await supabase.auth.getUser()).data.user?.id
  const rows = records.map((r) => ({
    organization_id: orgId,
    group_id: groupId,
    student_id: r.studentId,
    date,
    status: r.status,
    marked_by: userId,
  }))

  const { data, error } = await supabase
    .from('attendance')
    .upsert(rows, { onConflict: 'group_id,student_id,date' })
    .select()
  if (error) throw error
  return data
}

export async function getAttendanceHistory(orgId, { groupId = null, studentId = null, from = null, to = null } = {}) {
  let query = supabase
    .from('attendance')
    .select('*, students(id, full_name), groups(id, name)')
    .eq('organization_id', orgId)

  if (groupId) query = query.eq('group_id', groupId)
  if (studentId) query = query.eq('student_id', studentId)
  if (from) query = query.gte('date', from)
  if (to) query = query.lte('date', to)

  const { data, error } = await query.order('date', { ascending: false })
  if (error) throw error
  return data
}

export function computeAttendanceRate(records) {
  if (!records.length) return 0
  const present = records.filter((r) => r.status === 'present' || r.status === 'late').length
  return Math.round((present / records.length) * 100)
}

export async function getTodayAttendanceSummary(orgId, date) {
  const { data, error } = await supabase
    .from('attendance')
    .select('status')
    .eq('organization_id', orgId)
    .eq('date', date)
  if (error) throw error
  const summary = { present: 0, absent: 0, late: 0, excused: 0 }
  for (const row of data) summary[row.status] = (summary[row.status] ?? 0) + 1
  return summary
}

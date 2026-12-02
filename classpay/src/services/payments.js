import { supabase } from '../lib/supabaseClient'
import { currentPeriod } from '../lib/period'

// Lazily creates a payment_periods row (status 'unpaid', amount_paid 0) for
// every active student who doesn't have one yet for this period, so the
// payments table/dashboard/group revenue always reflect every active
// student without ever auto-marking anyone as paid.
export async function ensurePeriodsForActiveStudents(orgId, period) {
  const { data: students, error: studentsErr } = await supabase
    .from('students')
    .select('id, monthly_tuition')
    .eq('organization_id', orgId)
    .eq('status', 'active')
  if (studentsErr) throw studentsErr
  if (!students.length) return

  const rows = students.map((s) => ({
    organization_id: orgId,
    student_id: s.id,
    period,
    tuition_amount: s.monthly_tuition,
  }))

  const { error } = await supabase
    .from('payment_periods')
    .upsert(rows, { onConflict: 'student_id,period', ignoreDuplicates: true })
  if (error) throw error
}

export async function getOrCreatePeriod(studentId, period) {
  const { data, error } = await supabase.rpc('get_or_create_payment_period', {
    p_student_id: studentId,
    p_period: period,
  })
  if (error) throw error
  return data
}

export async function recordPayment(orgId, { studentId, period, amount, paymentDate, paymentMethod, note }) {
  const paymentPeriod = await getOrCreatePeriod(studentId, period)

  const { data, error } = await supabase
    .from('payments')
    .insert({
      organization_id: orgId,
      student_id: studentId,
      payment_period_id: paymentPeriod.id,
      amount,
      payment_date: paymentDate,
      payment_method: paymentMethod,
      note: note || null,
      created_by: (await supabase.auth.getUser()).data.user?.id,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updatePayment(paymentId, patch) {
  const { data, error } = await supabase.from('payments').update(patch).eq('id', paymentId).select().single()
  if (error) throw error
  return data
}

export async function deletePayment(paymentId) {
  const { error } = await supabase.from('payments').delete().eq('id', paymentId)
  if (error) throw error
}

export async function listPaymentsForPeriodId(paymentPeriodId) {
  const { data, error } = await supabase
    .from('payments')
    .select('*')
    .eq('payment_period_id', paymentPeriodId)
    .order('payment_date', { ascending: false })
  if (error) throw error
  return data
}

export async function listPaymentsForStudent(studentId) {
  const { data, error } = await supabase
    .from('payments')
    .select('*, payment_periods(period, tuition_amount)')
    .eq('student_id', studentId)
    .order('payment_date', { ascending: false })
  if (error) throw error
  return data
}

export async function listPeriodsForOrg(orgId, period = currentPeriod()) {
  await ensurePeriodsForActiveStudents(orgId, period)
  const { data, error } = await supabase
    .from('payment_periods')
    .select('*, students(id, full_name, phone, status, group_students(group_id, groups(id, name)))')
    .eq('organization_id', orgId)
    .eq('period', period)
  if (error) throw error
  return data.filter((row) => row.students?.status === 'active')
}

export async function listOverdueStudents(orgId, period = currentPeriod(), limit = 10) {
  await ensurePeriodsForActiveStudents(orgId, period)
  const { data, error } = await supabase
    .from('payment_periods')
    .select('*, students(id, full_name, phone, parent_name, parent_phone, status)')
    .eq('organization_id', orgId)
    .eq('period', period)
    .neq('status', 'paid')
    .order('amount_paid', { ascending: true })
    .limit(limit)
  if (error) throw error
  return data.filter((row) => row.students?.status === 'active')
}

export async function listRecentPayments(orgId, limit = 8) {
  const { data, error } = await supabase
    .from('payments')
    .select('*, students(id, full_name)')
    .eq('organization_id', orgId)
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return data
}

export async function markReminderSent(periodId) {
  const { error } = await supabase
    .from('payment_periods')
    .update({ reminder_sent_at: new Date().toISOString() })
    .eq('id', periodId)
  if (error) throw error
}

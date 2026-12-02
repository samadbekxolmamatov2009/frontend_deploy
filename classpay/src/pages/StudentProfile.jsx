import { useNavigate, useParams, Link } from 'react-router-dom'
import { ArrowLeft, Phone, User, Wallet, CalendarCheck } from 'lucide-react'
import { PageHeader } from '../components/ui/PageHeader'
import { Card, CardBody, CardHeader, CardTitle } from '../components/ui/Card'
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table'
import { StatusBadge } from '../components/ui/Badge'
import { EmptyState } from '../components/ui/EmptyState'
import { Button } from '../components/ui/Button'
import { FullPageSpinner } from '../components/ui/FullPageSpinner'
import { useOrg } from '../context/OrgContext'
import { useAsync } from '../hooks/useAsync'
import { getStudent, getPaymentStatusMap } from '../services/students'
import { listPaymentsForStudent } from '../services/payments'
import { getAttendanceHistory, computeAttendanceRate } from '../services/attendance'
import { formatCurrency } from '../lib/currency'
import { currentPeriod, periodLabel } from '../lib/period'

export default function StudentProfile() {
  const { studentId } = useParams()
  const navigate = useNavigate()
  const { organization } = useOrg()

  const { data: student, loading } = useAsync(() => getStudent(studentId), [studentId])
  const { data: payments } = useAsync(() => listPaymentsForStudent(studentId), [studentId])
  const { data: attendance } = useAsync(() => getAttendanceHistory(organization.id, { studentId }), [organization.id, studentId])
  const { data: statusMap } = useAsync(
    () => getPaymentStatusMap(organization.id, currentPeriod(), [studentId]),
    [organization.id, studentId]
  )

  if (loading || !student) return <FullPageSpinner />

  const currency = organization.currency
  const group = student.group_students?.[0]?.groups
  const currentStatus = statusMap?.[studentId] ?? 'unpaid'
  const attendanceRate = computeAttendanceRate(attendance ?? [])

  return (
    <div>
      <button onClick={() => navigate(-1)} className="mb-4 flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <PageHeader
        title={student.full_name}
        subtitle={`Enrolled ${new Date(student.enrollment_date).toLocaleDateString()}`}
        actions={
          <Link to={`/app/payments?studentId=${studentId}&new=1`}>
            <Button>
              <Wallet className="h-4 w-4" /> Record payment
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs uppercase tracking-wide text-gray-400">Monthly tuition</p>
          <p className="mt-2 text-xl font-semibold text-gray-900">{formatCurrency(student.monthly_tuition, currency)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs uppercase tracking-wide text-gray-400">{periodLabel(currentPeriod())} status</p>
          <div className="mt-2">
            <StatusBadge status={currentStatus} />
          </div>
        </Card>
        <Card className="p-5">
          <p className="text-xs uppercase tracking-wide text-gray-400">Attendance rate</p>
          <p className="mt-2 text-xl font-semibold text-gray-900">{attendanceRate}%</p>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Student information</CardTitle>
          </CardHeader>
          <CardBody className="space-y-4">
            <InfoRow icon={User} label="Full name" value={student.full_name} />
            <InfoRow icon={Phone} label="Phone" value={student.phone || '—'} />
            <InfoRow icon={User} label="Parent / guardian" value={student.parent_name || '—'} />
            <InfoRow icon={Phone} label="Parent phone" value={student.parent_phone || '—'} />
            <InfoRow icon={User} label="Group" value={group?.name ?? 'Not assigned'} />
            <InfoRow icon={CalendarCheck} label="Status" value={<StatusBadge status={student.status} />} />
            {student.notes && (
              <div>
                <p className="text-xs text-gray-400">Notes</p>
                <p className="mt-1 text-sm text-gray-700">{student.notes}</p>
              </div>
            )}
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Payment history</CardTitle>
          </CardHeader>
          <CardBody className="p-0">
            {!payments?.length ? (
              <div className="p-5">
                <EmptyState icon={Wallet} title="No payments recorded" description="Payments for this student will appear here." />
              </div>
            ) : (
              <Table>
                <Thead>
                  <Tr>
                    <Th>Date</Th>
                    <Th>Period</Th>
                    <Th>Amount</Th>
                    <Th>Method</Th>
                    <Th>Note</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {payments.map((p) => (
                    <Tr key={p.id}>
                      <Td>{new Date(p.payment_date).toLocaleDateString()}</Td>
                      <Td>{periodLabel(p.payment_periods?.period)}</Td>
                      <Td className="font-medium text-gray-900">{formatCurrency(p.amount, currency)}</Td>
                      <Td className="capitalize">{p.payment_method.replace('_', ' ')}</Td>
                      <Td className="max-w-[160px] truncate">{p.note || '—'}</Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            )}
          </CardBody>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Attendance history</CardTitle>
        </CardHeader>
        <CardBody className="p-0">
          {!attendance?.length ? (
            <div className="p-5">
              <EmptyState icon={CalendarCheck} title="No attendance recorded" description="Attendance marks for this student will appear here." />
            </div>
          ) : (
            <Table>
              <Thead>
                <Tr>
                  <Th>Date</Th>
                  <Th>Group</Th>
                  <Th>Status</Th>
                </Tr>
              </Thead>
              <Tbody>
                {attendance.map((a) => (
                  <Tr key={a.id}>
                    <Td>{new Date(a.date).toLocaleDateString()}</Td>
                    <Td>{a.groups?.name}</Td>
                    <Td>
                      <StatusBadge status={a.status} />
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          )}
        </CardBody>
      </Card>
    </div>
  )
}

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
      <div>
        <p className="text-xs text-gray-400">{label}</p>
        <div className="text-sm font-medium text-gray-800">{value}</div>
      </div>
    </div>
  )
}

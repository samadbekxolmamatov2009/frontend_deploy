import { useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { ArrowLeft, UserPlus, UserMinus, CalendarCheck } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '../components/ui/PageHeader'
import { Card, CardBody, CardHeader, CardTitle } from '../components/ui/Card'
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table'
import { StatusBadge } from '../components/ui/Badge'
import { EmptyState } from '../components/ui/EmptyState'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { FullPageSpinner } from '../components/ui/FullPageSpinner'
import { AssignStudentModal } from '../components/groups/AssignStudentModal'
import { useOrg } from '../context/OrgContext'
import { useAsync } from '../hooks/useAsync'
import { getGroup, getGroupRevenue } from '../services/groups'
import { listStudents, assignStudentToGroup, removeStudentFromGroup } from '../services/students'
import { getAttendanceHistory, computeAttendanceRate } from '../services/attendance'
import { formatCurrency } from '../lib/currency'
import { currentPeriod, periodLabel } from '../lib/period'

export default function GroupProfile() {
  const { groupId } = useParams()
  const navigate = useNavigate()
  const { organization } = useOrg()
  const [tick, setTick] = useState(0)
  const [assignOpen, setAssignOpen] = useState(false)
  const [assigning, setAssigning] = useState(false)
  const [removeTarget, setRemoveTarget] = useState(null)

  const { data: group, loading } = useAsync(() => getGroup(groupId), [groupId, tick])
  const { data: revenue } = useAsync(() => getGroupRevenue(organization.id, groupId, currentPeriod()), [organization.id, groupId, tick])
  const { data: attendance } = useAsync(() => getAttendanceHistory(organization.id, { groupId }), [organization.id, groupId, tick])
  const { data: allActiveStudents } = useAsync(
    () => listStudents(organization.id, { status: 'active', pageSize: 1000 }),
    [organization.id, tick]
  )

  if (loading || !group) return <FullPageSpinner />

  const members = group.group_students ?? []
  const memberIds = new Set(members.map((m) => m.student_id))
  const availableStudents = (allActiveStudents?.rows ?? []).filter((s) => !memberIds.has(s.id))
  const attendanceRate = computeAttendanceRate(attendance ?? [])

  const handleAssign = async (studentId) => {
    setAssigning(true)
    try {
      await assignStudentToGroup(organization.id, studentId, groupId)
      toast.success('Student assigned')
      setAssignOpen(false)
      setTick((v) => v + 1)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setAssigning(false)
    }
  }

  const handleRemove = async () => {
    try {
      await removeStudentFromGroup(removeTarget.student_id, groupId)
      toast.success('Student removed from group')
      setRemoveTarget(null)
      setTick((v) => v + 1)
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <div>
      <button onClick={() => navigate(-1)} className="mb-4 flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <PageHeader
        title={group.name}
        subtitle={`${group.subject || 'No subject'} · ${group.teacher_name || 'No teacher assigned'}`}
        actions={
          <Button onClick={() => setAssignOpen(true)}>
            <UserPlus className="h-4 w-4" /> Assign student
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs uppercase tracking-wide text-gray-400">Students</p>
          <p className="mt-2 text-xl font-semibold text-gray-900">
            {members.length}
            {group.capacity ? ` / ${group.capacity}` : ''}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs uppercase tracking-wide text-gray-400">{periodLabel(currentPeriod())} revenue</p>
          <p className="mt-2 text-xl font-semibold text-gray-900">
            {revenue ? formatCurrency(revenue.collected, organization.currency) : '—'}
          </p>
          {revenue && (
            <p className="mt-1 text-xs text-gray-400">
              of {formatCurrency(revenue.expected, organization.currency)} expected
            </p>
          )}
        </Card>
        <Card className="p-5">
          <p className="text-xs uppercase tracking-wide text-gray-400">Attendance rate</p>
          <p className="mt-2 text-xl font-semibold text-gray-900">{attendanceRate}%</p>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Students in this group</CardTitle>
        </CardHeader>
        <CardBody className="p-0">
          {members.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={UserPlus} title="No students assigned" description="Assign students to this group to track their tuition and attendance." />
            </div>
          ) : (
            <Table>
              <Thead>
                <Tr>
                  <Th>Name</Th>
                  <Th>Phone</Th>
                  <Th>Monthly tuition</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Actions</Th>
                </Tr>
              </Thead>
              <Tbody>
                {members.map((m) => (
                  <Tr key={m.student_id}>
                    <Td>
                      <Link to={`/app/students/${m.student_id}`} className="font-medium text-gray-900 hover:text-accent-600">
                        {m.students?.full_name}
                      </Link>
                    </Td>
                    <Td>{m.students?.phone || '—'}</Td>
                    <Td>{formatCurrency(m.students?.monthly_tuition, organization.currency)}</Td>
                    <Td>
                      <StatusBadge status={m.students?.status} />
                    </Td>
                    <Td>
                      <div className="flex justify-end">
                        <Button variant="ghost" size="sm" onClick={() => setRemoveTarget(m)}>
                          <UserMinus className="h-4 w-4" />
                        </Button>
                      </div>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          )}
        </CardBody>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Recent attendance</CardTitle>
          <Link to="/app/attendance" className="text-xs font-medium text-accent-600 hover:text-accent-700">
            Mark attendance
          </Link>
        </CardHeader>
        <CardBody className="p-0">
          {!attendance?.length ? (
            <div className="p-5">
              <EmptyState icon={CalendarCheck} title="No attendance yet" />
            </div>
          ) : (
            <Table>
              <Thead>
                <Tr>
                  <Th>Date</Th>
                  <Th>Student</Th>
                  <Th>Status</Th>
                </Tr>
              </Thead>
              <Tbody>
                {attendance.slice(0, 15).map((a) => (
                  <Tr key={a.id}>
                    <Td>{new Date(a.date).toLocaleDateString()}</Td>
                    <Td>{a.students?.full_name}</Td>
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

      <AssignStudentModal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        onAssign={handleAssign}
        availableStudents={availableStudents}
        submitting={assigning}
      />

      <ConfirmDialog
        open={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        onConfirm={handleRemove}
        title="Remove student from group?"
        description={`${removeTarget?.students?.full_name} will no longer be part of ${group.name}.`}
        confirmLabel="Remove"
      />
    </div>
  )
}

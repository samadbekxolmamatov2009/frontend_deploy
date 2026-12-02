import { useEffect, useMemo, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Plus, Search, Users, Archive, ArchiveRestore, Pencil } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Card } from '../components/ui/Card'
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table'
import { SkeletonRows } from '../components/ui/Skeleton'
import { EmptyState } from '../components/ui/EmptyState'
import { Pagination } from '../components/ui/Pagination'
import { StatusBadge } from '../components/ui/Badge'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { StudentFormModal } from '../components/students/StudentFormModal'
import { useOrg } from '../context/OrgContext'
import { useAsync } from '../hooks/useAsync'
import { listStudents, createStudent, updateStudent, archiveStudent, getPaymentStatusMap } from '../services/students'
import { listGroups } from '../services/groups'
import { formatCurrency } from '../lib/currency'
import { currentPeriod } from '../lib/period'

export default function Students() {
  const { organization, limits } = useOrg()
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [groupId, setGroupId] = useState('all')
  const [status, setStatus] = useState('active')
  const [paymentStatus, setPaymentStatus] = useState('all')
  const [page, setPage] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [editingStudent, setEditingStudent] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [archiveTarget, setArchiveTarget] = useState(null)
  const [paymentStatusMap, setPaymentStatusMap] = useState({})
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setFormOpen(true)
      setSearchParams({}, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const { data: groups } = useAsync(() => listGroups(organization.id, { status: 'active' }), [organization.id, tick])

  const { data, loading } = useAsync(
    () => listStudents(organization.id, { search, groupId, status, paymentStatus, page }),
    [organization.id, search, groupId, status, paymentStatus, page, tick]
  )

  useEffect(() => {
    if (!data?.rows?.length || !organization) {
      setPaymentStatusMap({})
      return
    }
    getPaymentStatusMap(organization.id, currentPeriod(), data.rows.map((s) => s.id)).then(setPaymentStatusMap)
  }, [data, organization])

  const activeCount = useMemo(
    () => (status === 'active' ? data?.count ?? 0 : null),
    [status, data]
  )

  const openCreate = () => {
    setEditingStudent(null)
    setFormOpen(true)
  }

  const openEdit = (student) => {
    setEditingStudent({
      id: student.id,
      fullName: student.full_name,
      phone: student.phone ?? '',
      parentName: student.parent_name ?? '',
      parentPhone: student.parent_phone ?? '',
      groupId: student.group_students?.[0]?.group_id ?? '',
      monthlyTuition: student.monthly_tuition,
      enrollmentDate: student.enrollment_date,
      notes: student.notes ?? '',
    })
    setFormOpen(true)
  }

  const handleSubmit = async (values) => {
    setSubmitting(true)
    try {
      const payload = {
        full_name: values.fullName,
        phone: values.phone || null,
        parent_name: values.parentName || null,
        parent_phone: values.parentPhone || null,
        monthly_tuition: values.monthlyTuition,
        enrollment_date: values.enrollmentDate,
        notes: values.notes || null,
        groupId: values.groupId || null,
      }
      if (editingStudent) {
        await updateStudent(editingStudent.id, payload)
        toast.success('Student updated')
      } else {
        await createStudent(organization.id, payload)
        toast.success('Student added')
      }
      setFormOpen(false)
      setTick((v) => v + 1)
    } finally {
      setSubmitting(false)
    }
  }

  const handleArchive = async () => {
    try {
      await archiveStudent(archiveTarget.id, archiveTarget.status !== 'archived')
      toast.success(archiveTarget.status === 'archived' ? 'Student restored' : 'Student archived')
      setArchiveTarget(null)
      setTick((v) => v + 1)
    } catch (err) {
      toast.error(err.message)
    }
  }

  const limitReached = organization && activeCount !== null && limits && activeCount >= limits.students

  return (
    <div>
      <PageHeader
        title="Students"
        subtitle={limits ? `${data?.count ?? 0} of ${limits.students === Infinity ? '∞' : limits.students} active students used` : undefined}
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> Add student
          </Button>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              className="pl-9"
              placeholder="Search by name or phone"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(0)
              }}
            />
          </div>
          <Select value={groupId} onChange={(e) => { setGroupId(e.target.value); setPage(0) }} className="sm:w-44">
            <option value="all">All groups</option>
            {(groups ?? []).map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </Select>
          <Select value={paymentStatus} onChange={(e) => { setPaymentStatus(e.target.value); setPage(0) }} className="sm:w-44">
            <option value="all">Any payment status</option>
            <option value="paid">Paid this month</option>
            <option value="partially_paid">Partially paid</option>
            <option value="unpaid">Unpaid</option>
          </Select>
          <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(0) }} className="sm:w-36">
            <option value="active">Active</option>
            <option value="archived">Archived</option>
            <option value="all">All</option>
          </Select>
        </div>

        {loading && !data ? (
          <SkeletonRows rows={6} cols={6} />
        ) : data.rows.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No students found"
            description="Try adjusting your filters, or add your first student."
            actionLabel="Add student"
            onAction={openCreate}
          />
        ) : (
          <>
            <Table>
              <Thead>
                <Tr>
                  <Th>Name</Th>
                  <Th>Group</Th>
                  <Th>Monthly tuition</Th>
                  <Th>This month</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Actions</Th>
                </Tr>
              </Thead>
              <Tbody>
                {data.rows.map((student) => (
                  <Tr key={student.id}>
                    <Td>
                      <Link to={`/app/students/${student.id}`} className="font-medium text-gray-900 hover:text-accent-600">
                        {student.full_name}
                      </Link>
                      <p className="text-xs text-gray-400">{student.phone}</p>
                    </Td>
                    <Td>{student.group_students?.[0]?.groups?.name ?? '—'}</Td>
                    <Td>{formatCurrency(student.monthly_tuition, organization.currency)}</Td>
                    <Td>
                      <StatusBadge status={paymentStatusMap[student.id] ?? 'unpaid'} />
                    </Td>
                    <Td>
                      <StatusBadge status={student.status} />
                    </Td>
                    <Td>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(student)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setArchiveTarget(student)}>
                          {student.status === 'archived' ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                        </Button>
                      </div>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
            <Pagination page={page} pageSize={data.pageSize} total={data.count} onPageChange={setPage} />
          </>
        )}
      </Card>

      {limitReached && (
        <p className="mt-3 text-xs text-amber-600">
          You're at your plan's active student limit. Archive inactive students or upgrade your plan to add more.
        </p>
      )}

      <StudentFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSubmit}
        groups={groups ?? []}
        initialValues={editingStudent}
        submitting={submitting}
      />

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleArchive}
        title={archiveTarget?.status === 'archived' ? 'Restore student?' : 'Archive student?'}
        description={
          archiveTarget?.status === 'archived'
            ? `${archiveTarget?.full_name} will be marked active again.`
            : `${archiveTarget?.full_name} will be hidden from active lists. Their history is kept.`
        }
        confirmLabel={archiveTarget?.status === 'archived' ? 'Restore' : 'Archive'}
        variant={archiveTarget?.status === 'archived' ? 'primary' : 'danger'}
      />
    </div>
  )
}

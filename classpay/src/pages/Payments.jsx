import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Plus, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { Select } from '../components/ui/Select'
import { Card } from '../components/ui/Card'
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table'
import { SkeletonRows } from '../components/ui/Skeleton'
import { EmptyState } from '../components/ui/EmptyState'
import { StatusBadge } from '../components/ui/Badge'
import { RecordPaymentModal } from '../components/payments/RecordPaymentModal'
import { PaymentDetailsModal } from '../components/payments/PaymentDetailsModal'
import { useOrg } from '../context/OrgContext'
import { useAsync } from '../hooks/useAsync'
import { listPeriodsForOrg, recordPayment } from '../services/payments'
import { listStudents } from '../services/students'
import { formatCurrency } from '../lib/currency'
import { currentPeriod, periodLabel, shiftPeriod } from '../lib/period'

export default function Payments() {
  const { organization } = useOrg()
  const [searchParams, setSearchParams] = useSearchParams()
  const [period, setPeriod] = useState(currentPeriod())
  const [statusFilter, setStatusFilter] = useState('all')
  const [tick, setTick] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [formDefaults, setFormDefaults] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [detailsPeriod, setDetailsPeriod] = useState(null)

  const { data: students } = useAsync(
    () => listStudents(organization.id, { status: 'active', pageSize: 1000 }),
    [organization.id, tick]
  )
  const { data: periods, loading } = useAsync(
    () => listPeriodsForOrg(organization.id, period),
    [organization.id, period, tick]
  )

  useEffect(() => {
    const studentId = searchParams.get('studentId')
    if (searchParams.get('new') === '1') {
      setFormDefaults({ studentId: studentId ?? '', period })
      setFormOpen(true)
      setSearchParams({}, { replace: true })
    }
  }, [searchParams, setSearchParams, period])

  const filtered = (periods ?? []).filter((p) => (statusFilter === 'all' ? true : p.status === statusFilter))

  const handleRecord = async (values) => {
    setSubmitting(true)
    try {
      await recordPayment(organization.id, values)
      toast.success('Payment recorded')
      setFormOpen(false)
      setTick((v) => v + 1)
    } finally {
      setSubmitting(false)
    }
  }

  const openDetails = (row) => {
    setDetailsPeriod(row)
  }

  return (
    <div>
      <PageHeader
        title="Payments"
        subtitle="Track tuition collection by month. Payments never overwrite history — each one is kept."
        actions={
          <Button
            onClick={() => {
              setFormDefaults({ period })
              setFormOpen(true)
            }}
          >
            <Plus className="h-4 w-4" /> Record payment
          </Button>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setPeriod((p) => shiftPeriod(p, -1))}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="w-40 text-center text-sm font-medium text-gray-700">{periodLabel(period)}</span>
            <Button variant="secondary" size="sm" onClick={() => setPeriod((p) => shiftPeriod(p, 1))}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="sm:w-48">
            <option value="all">All statuses</option>
            <option value="paid">Paid</option>
            <option value="partially_paid">Partially paid</option>
            <option value="unpaid">Unpaid</option>
          </Select>
        </div>

        {loading ? (
          <SkeletonRows rows={6} cols={6} />
        ) : filtered.length === 0 ? (
          <EmptyState icon={Wallet} title="No payment records" description="No students have a payment period here yet for this filter." />
        ) : (
          <Table>
            <Thead>
              <Tr>
                <Th>Student</Th>
                <Th>Group</Th>
                <Th>Tuition</Th>
                <Th>Paid</Th>
                <Th>Remaining</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </Tr>
            </Thead>
            <Tbody>
              {filtered.map((row) => (
                <Tr key={row.student_id} className="cursor-pointer" onClick={() => openDetails(row)}>
                  <Td className="font-medium text-gray-900">{row.students?.full_name}</Td>
                  <Td>{row.students?.group_students?.[0]?.groups?.name ?? '—'}</Td>
                  <Td>{formatCurrency(row.tuition_amount, organization.currency)}</Td>
                  <Td>{formatCurrency(row.amount_paid, organization.currency)}</Td>
                  <Td>{formatCurrency(Math.max(row.tuition_amount - row.amount_paid, 0), organization.currency)}</Td>
                  <Td>
                    <StatusBadge status={row.status} />
                  </Td>
                  <Td onClick={(e) => e.stopPropagation()}>
                    <div className="flex justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setFormDefaults({ studentId: row.students.id, period })
                          setFormOpen(true)
                        }}
                      >
                        Add payment
                      </Button>
                    </div>
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        )}
      </Card>

      <RecordPaymentModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleRecord}
        students={students?.rows ?? []}
        defaultStudentId={formDefaults.studentId}
        defaultPeriod={formDefaults.period}
        submitting={submitting}
      />

      <PaymentDetailsModal
        open={Boolean(detailsPeriod)}
        onClose={() => setDetailsPeriod(null)}
        period={detailsPeriod}
        onChanged={() => setTick((v) => v + 1)}
      />
    </div>
  )
}

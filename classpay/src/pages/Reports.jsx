import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Card, CardBody, CardHeader, CardTitle } from '../components/ui/Card'
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table'
import { BarChartCard } from '../components/reports/BarChartCard'
import { PieChartCard } from '../components/reports/PieChartCard'
import { useOrg } from '../context/OrgContext'
import { useAsync } from '../hooks/useAsync'
import {
  getCollectionReport,
  getRevenueByGroup,
  getRevenueByMethod,
  getPaymentsForExport,
  getAttendanceForExport,
  toCsv,
  downloadCsv,
} from '../services/reports'
import { formatCurrency } from '../lib/currency'
import { periodLabel } from '../lib/period'

function toPeriod(dateStr) {
  return dateStr.slice(0, 7)
}

export default function Reports() {
  const { organization } = useOrg()
  const currency = organization.currency
  const today = new Date().toISOString().slice(0, 10)
  const monthAgo = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const [startDate, setStartDate] = useState(monthAgo)
  const [endDate, setEndDate] = useState(today)

  const startPeriod = toPeriod(startDate)
  const endPeriod = toPeriod(endDate)

  const { data: collection, loading: collectionLoading } = useAsync(
    () => getCollectionReport(organization.id, startPeriod, endPeriod),
    [organization.id, startPeriod, endPeriod]
  )
  const { data: byGroup } = useAsync(() => getRevenueByGroup(organization.id, startDate, endDate), [organization.id, startDate, endDate])
  const { data: byMethod } = useAsync(() => getRevenueByMethod(organization.id, startDate, endDate), [organization.id, startDate, endDate])

  const totals = useMemo(() => {
    if (!collection) return { expected: 0, collected: 0, outstanding: 0, rate: 0 }
    const expected = collection.reduce((s, c) => s + c.expected, 0)
    const collected = collection.reduce((s, c) => s + c.collected, 0)
    return { expected, collected, outstanding: Math.max(expected - collected, 0), rate: expected ? Math.round((collected / expected) * 100) : 0 }
  }, [collection])

  const exportPayments = async () => {
    const rows = await getPaymentsForExport(organization.id, startDate, endDate)
    if (!rows.length) return toast.error('No payments to export for this range')
    const csv = toCsv(rows, [
      { label: 'Date', get: (r) => r.payment_date },
      { label: 'Student', get: (r) => r.students?.full_name },
      { label: 'Period', get: (r) => r.payment_periods?.period },
      { label: 'Amount', get: (r) => r.amount },
      { label: 'Method', get: (r) => r.payment_method },
      { label: 'Note', get: (r) => r.note },
    ])
    downloadCsv(`payments_${startDate}_to_${endDate}.csv`, csv)
  }

  const exportAttendance = async () => {
    const rows = await getAttendanceForExport(organization.id, startDate, endDate)
    if (!rows.length) return toast.error('No attendance to export for this range')
    const csv = toCsv(rows, [
      { label: 'Date', get: (r) => r.date },
      { label: 'Student', get: (r) => r.students?.full_name },
      { label: 'Group', get: (r) => r.groups?.name },
      { label: 'Status', get: (r) => r.status },
    ])
    downloadCsv(`attendance_${startDate}_to_${endDate}.csv`, csv)
  }

  return (
    <div>
      <PageHeader
        title="Reports"
        subtitle="All figures are calculated from real payment and attendance records."
        actions={
          <div className="flex items-center gap-2">
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            <span className="text-sm text-gray-400">to</span>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
        }
      />

      <div className="mb-6 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={exportPayments}>
          <Download className="h-4 w-4" /> Export payments CSV
        </Button>
        <Button variant="secondary" onClick={exportAttendance}>
          <Download className="h-4 w-4" /> Export attendance CSV
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <SummaryStat label="Expected tuition" value={formatCurrency(totals.expected, currency)} />
        <SummaryStat label="Collected" value={formatCurrency(totals.collected, currency)} tone="text-emerald-600" />
        <SummaryStat label="Outstanding" value={formatCurrency(totals.outstanding, currency)} tone="text-amber-600" />
        <SummaryStat label="Collection rate" value={`${totals.rate}%`} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <BarChartCard
          title="Revenue by group"
          data={byGroup}
          dataKey="total"
          nameKey="name"
          formatter={(v) => formatCurrency(v, currency)}
        />
        <PieChartCard title="Revenue by payment method" data={byMethod} dataKey="total" nameKey="method" formatter={(v) => formatCurrency(v, currency)} />
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Monthly collection rate</CardTitle>
        </CardHeader>
        <CardBody className="p-0">
          {collectionLoading ? null : (
            <Table>
              <Thead>
                <Tr>
                  <Th>Month</Th>
                  <Th>Expected</Th>
                  <Th>Collected</Th>
                  <Th>Outstanding</Th>
                  <Th>Rate</Th>
                </Tr>
              </Thead>
              <Tbody>
                {(collection ?? []).map((row) => (
                  <Tr key={row.period}>
                    <Td>{periodLabel(row.period)}</Td>
                    <Td>{formatCurrency(row.expected, currency)}</Td>
                    <Td>{formatCurrency(row.collected, currency)}</Td>
                    <Td>{formatCurrency(row.outstanding, currency)}</Td>
                    <Td>{row.collectionRate}%</Td>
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

function SummaryStat({ label, value, tone = 'text-gray-900' }) {
  return (
    <Card className="p-5">
      <p className="text-xs uppercase tracking-wide text-gray-400">{label}</p>
      <p className={`mt-2 text-xl font-semibold ${tone}`}>{value}</p>
    </Card>
  )
}

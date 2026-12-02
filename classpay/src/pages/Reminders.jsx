import { useState } from 'react'
import { Copy, Phone, CheckCircle2, BellRing } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '../components/ui/PageHeader'
import { Card, CardBody } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Textarea } from '../components/ui/Input'
import { EmptyState } from '../components/ui/EmptyState'
import { SkeletonRows } from '../components/ui/Skeleton'
import { Modal } from '../components/ui/Modal'
import { StatusBadge } from '../components/ui/Badge'
import { useOrg } from '../context/OrgContext'
import { useAsync } from '../hooks/useAsync'
import { listPeriodsForOrg, markReminderSent } from '../services/payments'
import { formatCurrency } from '../lib/currency'
import { currentPeriod } from '../lib/period'

export default function Reminders() {
  const { organization } = useOrg()
  const [tick, setTick] = useState(0)
  const [activeTarget, setActiveTarget] = useState(null)
  const [message, setMessage] = useState('')

  const { data: periods, loading } = useAsync(
    () => listPeriodsForOrg(organization.id, currentPeriod()),
    [organization.id, tick]
  )

  const unpaid = (periods ?? []).filter((p) => p.status !== 'paid')

  const openReminder = (row) => {
    const remaining = Number(row.tuition_amount) - Number(row.amount_paid)
    const text = (organization.reminder_template || '').replace('{amount}', formatCurrency(remaining, organization.currency))
    setMessage(text)
    setActiveTarget(row)
  }

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message)
      toast.success('Message copied')
    } catch {
      toast.error('Could not copy message')
    }
  }

  const markSent = async () => {
    try {
      await markReminderSent(activeTarget.id)
      toast.success('Marked as sent')
      setActiveTarget(null)
      setTick((v) => v + 1)
    } catch (err) {
      toast.error(err.message)
    }
  }

  const phone = activeTarget?.students?.parent_phone || activeTarget?.students?.phone

  return (
    <div>
      <PageHeader title="Payment reminders" subtitle="Follow up with students who owe tuition this month." />

      <Card>
        <CardBody className="p-0">
          {loading ? (
            <SkeletonRows rows={5} cols={4} />
          ) : unpaid.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={CheckCircle2} title="No reminders needed" description="Every active student is paid up this month." />
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {unpaid.map((row) => (
                <li key={row.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{row.students?.full_name}</p>
                    <p className="text-xs text-gray-400">
                      {formatCurrency(Number(row.tuition_amount) - Number(row.amount_paid), organization.currency)} remaining
                      {row.reminder_sent_at && ` · reminded ${new Date(row.reminder_sent_at).toLocaleDateString()}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={row.status} />
                    <Button size="sm" variant="secondary" onClick={() => openReminder(row)}>
                      <BellRing className="h-4 w-4" /> Remind
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <Modal open={Boolean(activeTarget)} onClose={() => setActiveTarget(null)} title={`Remind ${activeTarget?.students?.full_name ?? ''}`}>
        <Textarea rows={5} value={message} onChange={(e) => setMessage(e.target.value)} />
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          {phone && (
            <a href={`tel:${phone}`}>
              <Button variant="secondary">
                <Phone className="h-4 w-4" /> Call
              </Button>
            </a>
          )}
          <Button variant="secondary" onClick={copyMessage}>
            <Copy className="h-4 w-4" /> Copy message
          </Button>
          <Button onClick={markSent}>
            <CheckCircle2 className="h-4 w-4" /> Mark as sent
          </Button>
        </div>
      </Modal>
    </div>
  )
}

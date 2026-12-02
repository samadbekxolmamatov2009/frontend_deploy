import { useState } from 'react'
import { toast } from 'sonner'
import { Trash2 } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { useAsync } from '../../hooks/useAsync'
import { useOrg } from '../../context/OrgContext'
import { listPaymentsForPeriodId, updatePayment, deletePayment } from '../../services/payments'
import { formatCurrency } from '../../lib/currency'
import { PAYMENT_METHODS } from '../../lib/constants'

export function PaymentDetailsModal({ open, onClose, period, onChanged }) {
  const { organization } = useOrg()
  const [tick, setTick] = useState(0)
  const [editingId, setEditingId] = useState(null)
  const [draft, setDraft] = useState({})
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [busy, setBusy] = useState(false)

  const { data: payments, loading } = useAsync(
    () => (period ? listPaymentsForPeriodId(period.id) : Promise.resolve([])),
    [period?.id, tick]
  )

  if (!period) return null

  const startEdit = (p) => {
    setEditingId(p.id)
    setDraft({ amount: p.amount, payment_date: p.payment_date, payment_method: p.payment_method, note: p.note ?? '' })
  }

  const saveEdit = async (paymentId) => {
    setBusy(true)
    try {
      await updatePayment(paymentId, draft)
      toast.success('Payment updated')
      setEditingId(null)
      setTick((v) => v + 1)
      onChanged?.()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const confirmDelete = async () => {
    setBusy(true)
    try {
      await deletePayment(deleteTarget.id)
      toast.success('Payment deleted')
      setDeleteTarget(null)
      setTick((v) => v + 1)
      onChanged?.()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={`Payments — ${period.students?.full_name}`} size="lg">
      <div className="mb-4 flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3 text-sm">
        <span className="text-gray-500">Tuition this period</span>
        <span className="font-semibold text-gray-900">{formatCurrency(period.tuition_amount, organization.currency)}</span>
      </div>

      {loading ? (
        <p className="text-sm text-gray-400">Loading…</p>
      ) : payments.length === 0 ? (
        <p className="text-sm text-gray-400">No payments recorded for this period yet.</p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {payments.map((p) => (
            <li key={p.id} className="py-3">
              {editingId === p.id ? (
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    step="0.01"
                    value={draft.amount}
                    onChange={(e) => setDraft((d) => ({ ...d, amount: e.target.value }))}
                  />
                  <Input
                    type="date"
                    value={draft.payment_date}
                    onChange={(e) => setDraft((d) => ({ ...d, payment_date: e.target.value }))}
                  />
                  <Select
                    value={draft.payment_method}
                    onChange={(e) => setDraft((d) => ({ ...d, payment_method: e.target.value }))}
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m.replace('_', ' ')}
                      </option>
                    ))}
                  </Select>
                  <Input value={draft.note} placeholder="Note" onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))} />
                  <div className="col-span-2 flex justify-end gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setEditingId(null)}>
                      Cancel
                    </Button>
                    <Button size="sm" loading={busy} onClick={() => saveEdit(p.id)}>
                      Save
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{formatCurrency(p.amount, organization.currency)}</p>
                    <p className="text-xs text-gray-400">
                      {new Date(p.payment_date).toLocaleDateString()} · {p.payment_method.replace('_', ' ')}
                      {p.note ? ` · ${p.note}` : ''}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => startEdit(p)}>
                      Edit
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(p)}>
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete this payment?"
        description="This removes the payment record and recalculates the student's balance for this period. This cannot be undone."
        confirmLabel="Delete"
        loading={busy}
      />
    </Modal>
  )
}

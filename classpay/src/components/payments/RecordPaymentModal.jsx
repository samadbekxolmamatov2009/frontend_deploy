import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Modal } from '../ui/Modal'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'
import { Button } from '../ui/Button'
import { paymentSchema } from '../../lib/validators'
import { PAYMENT_METHODS } from '../../lib/constants'
import { currentPeriod } from '../../lib/period'

export function RecordPaymentModal({ open, onClose, onSubmit, students, defaultStudentId, defaultPeriod, submitting }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(paymentSchema) })

  useEffect(() => {
    if (open) {
      reset({
        studentId: defaultStudentId ?? '',
        period: defaultPeriod ?? currentPeriod(),
        amount: '',
        paymentDate: new Date().toISOString().slice(0, 10),
        paymentMethod: 'cash',
        note: '',
      })
    }
  }, [open, defaultStudentId, defaultPeriod, reset])

  const submit = async (values) => {
    try {
      await onSubmit(values)
    } catch (err) {
      toast.error(err.message || 'Could not record payment')
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Record payment" size="md">
      <form onSubmit={handleSubmit(submit)} className="flex flex-col gap-4">
        <Select label="Student" error={errors.studentId?.message} {...register('studentId')}>
          <option value="">Select a student</option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.full_name}
            </option>
          ))}
        </Select>
        <Input label="Period (month)" type="month" error={errors.period?.message} {...register('period')} />
        <div className="grid grid-cols-2 gap-4">
          <Input label="Amount" type="number" step="0.01" error={errors.amount?.message} {...register('amount')} />
          <Input label="Payment date" type="date" error={errors.paymentDate?.message} {...register('paymentDate')} />
        </div>
        <Select label="Payment method" error={errors.paymentMethod?.message} {...register('paymentMethod')}>
          {PAYMENT_METHODS.map((m) => (
            <option key={m} value={m}>
              {m.replace('_', ' ')}
            </option>
          ))}
        </Select>
        <Input label="Note (optional)" error={errors.note?.message} {...register('note')} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Record payment
          </Button>
        </div>
      </form>
    </Modal>
  )
}

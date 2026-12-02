import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Modal } from '../ui/Modal'
import { Input, Textarea } from '../ui/Input'
import { Select } from '../ui/Select'
import { Button } from '../ui/Button'
import { studentSchema } from '../../lib/validators'

export function StudentFormModal({ open, onClose, onSubmit, groups, initialValues, submitting }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(studentSchema) })

  useEffect(() => {
    if (open) {
      reset(
        initialValues ?? {
          fullName: '',
          phone: '',
          parentName: '',
          parentPhone: '',
          groupId: '',
          monthlyTuition: 0,
          enrollmentDate: new Date().toISOString().slice(0, 10),
          notes: '',
        }
      )
    }
  }, [open, initialValues, reset])

  const submit = async (values) => {
    try {
      await onSubmit(values)
    } catch (err) {
      toast.error(err.message || 'Could not save student')
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={initialValues ? 'Edit student' : 'Add student'} size="lg">
      <form onSubmit={handleSubmit(submit)} className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input label="Full name" error={errors.fullName?.message} {...register('fullName')} />
          <Input label="Phone number" error={errors.phone?.message} {...register('phone')} />
          <Input label="Parent / guardian name" error={errors.parentName?.message} {...register('parentName')} />
          <Input label="Parent / guardian phone" error={errors.parentPhone?.message} {...register('parentPhone')} />
          <Select label="Group" error={errors.groupId?.message} {...register('groupId')}>
            <option value="">No group</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </Select>
          <Input
            label="Monthly tuition"
            type="number"
            step="0.01"
            error={errors.monthlyTuition?.message}
            {...register('monthlyTuition')}
          />
          <Input
            label="Enrollment date"
            type="date"
            error={errors.enrollmentDate?.message}
            {...register('enrollmentDate')}
          />
        </div>
        <Textarea label="Notes (optional)" error={errors.notes?.message} {...register('notes')} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Save
          </Button>
        </div>
      </form>
    </Modal>
  )
}

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Modal } from '../ui/Modal'
import { Input } from '../ui/Input'
import { Button } from '../ui/Button'
import { groupSchema } from '../../lib/validators'

export function GroupFormModal({ open, onClose, onSubmit, initialValues, submitting }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(groupSchema) })

  useEffect(() => {
    if (open) {
      reset(
        initialValues ?? {
          name: '',
          teacherName: '',
          subject: '',
          monthlyTuition: 0,
          schedule: '',
          capacity: '',
        }
      )
    }
  }, [open, initialValues, reset])

  const submit = async (values) => {
    try {
      await onSubmit(values)
    } catch (err) {
      toast.error(err.message || 'Could not save group')
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={initialValues ? 'Edit group' : 'Create group'} size="lg">
      <form onSubmit={handleSubmit(submit)} className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input label="Group name" error={errors.name?.message} {...register('name')} />
          <Input label="Teacher" error={errors.teacherName?.message} {...register('teacherName')} />
          <Input label="Subject" error={errors.subject?.message} {...register('subject')} />
          <Input
            label="Monthly tuition"
            type="number"
            step="0.01"
            error={errors.monthlyTuition?.message}
            {...register('monthlyTuition')}
          />
          <Input label="Schedule" placeholder="Mon/Wed/Fri 16:00" error={errors.schedule?.message} {...register('schedule')} />
          <Input label="Capacity" type="number" error={errors.capacity?.message} {...register('capacity')} />
        </div>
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

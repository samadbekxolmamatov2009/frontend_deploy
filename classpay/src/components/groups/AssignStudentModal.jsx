import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Modal } from '../ui/Modal'
import { Select } from '../ui/Select'
import { Button } from '../ui/Button'

export function AssignStudentModal({ open, onClose, onAssign, availableStudents, submitting }) {
  const [studentId, setStudentId] = useState('')

  const options = useMemo(() => availableStudents ?? [], [availableStudents])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!studentId) {
      toast.error('Select a student to assign')
      return
    }
    await onAssign(studentId)
    setStudentId('')
  }

  return (
    <Modal open={open} onClose={onClose} title="Assign student to group" size="sm">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Select label="Student" value={studentId} onChange={(e) => setStudentId(e.target.value)}>
          <option value="">Select a student</option>
          {options.map((s) => (
            <option key={s.id} value={s.id}>
              {s.full_name}
            </option>
          ))}
        </Select>
        {options.length === 0 && <p className="text-xs text-gray-400">All active students are already in this group.</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting} disabled={options.length === 0}>
            Assign
          </Button>
        </div>
      </form>
    </Modal>
  )
}

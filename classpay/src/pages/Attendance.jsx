import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { CheckCheck, UsersRound } from 'lucide-react'
import { PageHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { Select } from '../components/ui/Select'
import { Input } from '../components/ui/Input'
import { Card, CardBody } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { SkeletonRows } from '../components/ui/Skeleton'
import { useOrg } from '../context/OrgContext'
import { useAsync } from '../hooks/useAsync'
import { listGroups, getGroup } from '../services/groups'
import { getAttendanceForGroupDate, saveAttendance } from '../services/attendance'
import { ATTENDANCE_STATUSES } from '../lib/constants'
import { cn } from '../lib/cn'

const statusStyles = {
  present: 'bg-emerald-500 text-white border-emerald-500',
  absent: 'bg-red-500 text-white border-red-500',
  late: 'bg-amber-500 text-white border-amber-500',
  excused: 'bg-accent-500 text-white border-accent-500',
}

export default function Attendance() {
  const { organization } = useOrg()
  const [groupId, setGroupId] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [records, setRecords] = useState({})
  const [saving, setSaving] = useState(false)

  const { data: groups } = useAsync(() => listGroups(organization.id, { status: 'active' }), [organization.id])

  useEffect(() => {
    if (!groupId && groups?.length) setGroupId(groups[0].id)
  }, [groups, groupId])

  const { data: group, loading: groupLoading } = useAsync(
    () => (groupId ? getGroup(groupId) : Promise.resolve(null)),
    [groupId]
  )
  const { data: existing, loading: attendanceLoading } = useAsync(
    () => (groupId ? getAttendanceForGroupDate(organization.id, groupId, date) : Promise.resolve([])),
    [organization.id, groupId, date]
  )

  useEffect(() => {
    if (!group) return
    const next = {}
    for (const member of group.group_students ?? []) {
      const existingRecord = existing?.find((r) => r.student_id === member.student_id)
      next[member.student_id] = existingRecord?.status ?? 'present'
    }
    setRecords(next)
  }, [group, existing])

  const members = useMemo(
    () => (group?.group_students ?? []).filter((m) => m.students?.status === 'active'),
    [group]
  )

  const markAllPresent = () => {
    const next = {}
    for (const m of members) next[m.student_id] = 'present'
    setRecords(next)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      await saveAttendance(
        organization.id,
        groupId,
        date,
        members.map((m) => ({ studentId: m.student_id, status: records[m.student_id] ?? 'present' }))
      )
      toast.success('Attendance saved')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const loading = groupLoading || attendanceLoading

  return (
    <div>
      <PageHeader title="Attendance" subtitle="Select a group and date, then mark each student." />

      <Card>
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row">
            <Select value={groupId} onChange={(e) => setGroupId(e.target.value)} className="sm:w-56">
              {(groups ?? []).map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </Select>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="sm:w-48" />
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={markAllPresent}>
              <CheckCheck className="h-4 w-4" /> Mark all present
            </Button>
            <Button size="sm" onClick={handleSave} loading={saving} disabled={members.length === 0}>
              Save attendance
            </Button>
          </div>
        </div>

        <CardBody className="p-0">
          {!groups?.length ? (
            <div className="p-5">
              <EmptyState icon={UsersRound} title="No groups yet" description="Create a group first to mark attendance." />
            </div>
          ) : loading ? (
            <SkeletonRows rows={5} cols={2} />
          ) : members.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={UsersRound} title="No students in this group" description="Assign students to this group to mark attendance." />
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {members.map((m) => (
                <li key={m.student_id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-sm font-medium text-gray-900">{m.students?.full_name}</span>
                  <div className="flex flex-wrap gap-2">
                    {ATTENDANCE_STATUSES.map((s) => (
                      <button
                        key={s}
                        onClick={() => setRecords((r) => ({ ...r, [m.student_id]: s }))}
                        className={cn(
                          'rounded-full border px-3 py-1.5 text-xs font-medium capitalize transition-colors',
                          records[m.student_id] === s ? statusStyles[s] : 'border-gray-200 text-gray-500 hover:bg-gray-50'
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  )
}

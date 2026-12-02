import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Plus, UsersRound, Pencil, Archive, ArchiveRestore } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { Card, CardBody } from '../components/ui/Card'
import { Select } from '../components/ui/Select'
import { SkeletonCard } from '../components/ui/Skeleton'
import { EmptyState } from '../components/ui/EmptyState'
import { StatusBadge } from '../components/ui/Badge'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { GroupFormModal } from '../components/groups/GroupFormModal'
import { useOrg } from '../context/OrgContext'
import { useAsync } from '../hooks/useAsync'
import { listGroups, createGroup, updateGroup, archiveGroup } from '../services/groups'
import { formatCurrency } from '../lib/currency'

export default function Groups() {
  const { organization, limits } = useOrg()
  const [searchParams, setSearchParams] = useSearchParams()
  const [status, setStatus] = useState('active')
  const [formOpen, setFormOpen] = useState(false)
  const [editingGroup, setEditingGroup] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [archiveTarget, setArchiveTarget] = useState(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setFormOpen(true)
      setSearchParams({}, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const { data: groups, loading } = useAsync(() => listGroups(organization.id, { status }), [organization.id, status, tick])

  const openCreate = () => {
    setEditingGroup(null)
    setFormOpen(true)
  }

  const openEdit = (group) => {
    setEditingGroup({
      id: group.id,
      name: group.name,
      teacherName: group.teacher_name ?? '',
      subject: group.subject ?? '',
      monthlyTuition: group.monthly_tuition,
      schedule: group.schedule ?? '',
      capacity: group.capacity ?? '',
    })
    setFormOpen(true)
  }

  const handleSubmit = async (values) => {
    setSubmitting(true)
    try {
      const payload = {
        name: values.name,
        teacher_name: values.teacherName || null,
        subject: values.subject || null,
        monthly_tuition: values.monthlyTuition,
        schedule: values.schedule || null,
        capacity: values.capacity || null,
      }
      if (editingGroup) {
        await updateGroup(editingGroup.id, payload)
        toast.success('Group updated')
      } else {
        await createGroup(organization.id, payload)
        toast.success('Group created')
      }
      setFormOpen(false)
      setTick((v) => v + 1)
    } finally {
      setSubmitting(false)
    }
  }

  const handleArchive = async () => {
    try {
      await archiveGroup(archiveTarget.id, archiveTarget.status !== 'archived')
      toast.success(archiveTarget.status === 'archived' ? 'Group restored' : 'Group archived')
      setArchiveTarget(null)
      setTick((v) => v + 1)
    } catch (err) {
      toast.error(err.message)
    }
  }

  const activeCount = status === 'active' ? groups?.length ?? 0 : null
  const limitReached = limits && limits.groups !== Infinity && activeCount !== null && activeCount >= limits.groups

  return (
    <div>
      <PageHeader
        title="Groups"
        subtitle={limits ? `${activeCount ?? 0} of ${limits.groups === Infinity ? '∞' : limits.groups} active groups used` : undefined}
        actions={
          <div className="flex items-center gap-2">
            <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-36">
              <option value="active">Active</option>
              <option value="archived">Archived</option>
              <option value="all">All</option>
            </Select>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Create group
            </Button>
          </div>
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <SkeletonCard key={i} className="h-40" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title="No groups yet"
          description="Create your first group to start assigning students."
          actionLabel="Create group"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((group) => (
            <Card key={group.id}>
              <CardBody>
                <div className="flex items-start justify-between">
                  <div>
                    <Link to={`/app/groups/${group.id}`} className="text-base font-semibold text-gray-900 hover:text-accent-600">
                      {group.name}
                    </Link>
                    <p className="text-xs text-gray-400">{group.subject || 'No subject'}</p>
                  </div>
                  <StatusBadge status={group.status} />
                </div>
                <dl className="mt-4 space-y-2 text-sm">
                  <Row label="Teacher" value={group.teacher_name || '—'} />
                  <Row label="Schedule" value={group.schedule || '—'} />
                  <Row label="Students" value={`${group.studentCount}${group.capacity ? ` / ${group.capacity}` : ''}`} />
                  <Row label="Monthly tuition" value={formatCurrency(group.monthly_tuition, organization.currency)} />
                  <Row
                    label="Expected revenue"
                    value={formatCurrency(group.monthly_tuition * group.studentCount, organization.currency)}
                  />
                </dl>
                <div className="mt-4 flex justify-end gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(group)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setArchiveTarget(group)}>
                    {group.status === 'archived' ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                  </Button>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      {limitReached && (
        <p className="mt-3 text-xs text-amber-600">You're at your plan's active group limit. Upgrade to create more groups.</p>
      )}

      <GroupFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSubmit}
        initialValues={editingGroup}
        submitting={submitting}
      />

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleArchive}
        title={archiveTarget?.status === 'archived' ? 'Restore group?' : 'Archive group?'}
        description={
          archiveTarget?.status === 'archived'
            ? `${archiveTarget?.name} will be marked active again.`
            : `${archiveTarget?.name} will be hidden from active lists. Its history is kept.`
        }
        confirmLabel={archiveTarget?.status === 'archived' ? 'Restore' : 'Archive'}
        variant={archiveTarget?.status === 'archived' ? 'primary' : 'danger'}
      />
    </div>
  )
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-gray-400">{label}</dt>
      <dd className="font-medium text-gray-700">{value}</dd>
    </div>
  )
}

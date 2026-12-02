import { cn } from '../../lib/cn'

const tones = {
  gray: 'bg-gray-100 text-gray-700',
  green: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  red: 'bg-red-50 text-red-700',
  blue: 'bg-accent-50 text-accent-700',
}

const statusTones = {
  paid: 'green',
  partially_paid: 'amber',
  unpaid: 'red',
  active: 'green',
  archived: 'gray',
  present: 'green',
  absent: 'red',
  late: 'amber',
  excused: 'blue',
}

const statusLabels = {
  paid: 'Paid',
  partially_paid: 'Partial',
  unpaid: 'Unpaid',
  active: 'Active',
  archived: 'Archived',
  present: 'Present',
  absent: 'Absent',
  late: 'Late',
  excused: 'Excused',
}

export function Badge({ tone = 'gray', className, children }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium', tones[tone], className)}>
      {children}
    </span>
  )
}

export function StatusBadge({ status, className }) {
  const tone = statusTones[status] ?? 'gray'
  const label = statusLabels[status] ?? status
  return (
    <Badge tone={tone} className={className}>
      {label}
    </Badge>
  )
}

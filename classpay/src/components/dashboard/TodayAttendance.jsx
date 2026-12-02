import { Card, CardBody, CardHeader, CardTitle } from '../ui/Card'
import { useLocale } from '../../context/LocaleContext'

const items = [
  { key: 'present', label: 'Present', color: 'text-emerald-600' },
  { key: 'absent', label: 'Absent', color: 'text-red-600' },
  { key: 'late', label: 'Late', color: 'text-amber-600' },
  { key: 'excused', label: 'Excused', color: 'text-accent-600' },
]

export function TodayAttendance({ summary }) {
  const { t } = useLocale()
  const total = Object.values(summary).reduce((a, b) => a + b, 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('dashboard.todayAttendance')}</CardTitle>
      </CardHeader>
      <CardBody>
        {total === 0 ? (
          <p className="text-sm text-gray-400">No attendance marked yet today.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {items.map((item) => (
              <div key={item.key}>
                <p className={`text-2xl font-semibold ${item.color}`}>{summary[item.key] ?? 0}</p>
                <p className="text-xs text-gray-400">{item.label}</p>
              </div>
            ))}
          </div>
        )}
      </CardBody>
    </Card>
  )
}

import { useNavigate } from 'react-router-dom'
import { UserPlus, UsersRound, Wallet, CalendarCheck } from 'lucide-react'
import { Card, CardBody, CardHeader, CardTitle } from '../ui/Card'
import { useLocale } from '../../context/LocaleContext'

export function QuickActions() {
  const { t } = useLocale()
  const navigate = useNavigate()

  const actions = [
    { label: 'Add student', icon: UserPlus, to: '/app/students?new=1' },
    { label: 'Create group', icon: UsersRound, to: '/app/groups?new=1' },
    { label: 'Record payment', icon: Wallet, to: '/app/payments?new=1' },
    { label: 'Mark attendance', icon: CalendarCheck, to: '/app/attendance' },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('dashboard.quickActions')}</CardTitle>
      </CardHeader>
      <CardBody>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {actions.map((a) => (
            <button
              key={a.label}
              onClick={() => navigate(a.to)}
              className="flex flex-col items-center gap-2 rounded-xl border border-gray-100 px-3 py-4 text-center hover:border-accent-200 hover:bg-accent-50/50"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
                <a.icon className="h-5 w-5" />
              </span>
              <span className="text-xs font-medium text-gray-700">{a.label}</span>
            </button>
          ))}
        </div>
      </CardBody>
    </Card>
  )
}

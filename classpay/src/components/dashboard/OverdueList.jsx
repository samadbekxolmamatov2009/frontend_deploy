import { Link } from 'react-router-dom'
import { Card, CardBody, CardHeader, CardTitle } from '../ui/Card'
import { EmptyState } from '../ui/EmptyState'
import { CheckCircle2 } from 'lucide-react'
import { useLocale } from '../../context/LocaleContext'
import { useOrg } from '../../context/OrgContext'
import { formatCurrency } from '../../lib/currency'
import { StatusBadge } from '../ui/Badge'

export function OverdueList({ periods }) {
  const { t } = useLocale()
  const { organization } = useOrg()
  const currency = organization?.currency ?? 'UZS'

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('dashboard.overdueStudents')}</CardTitle>
        <Link to="/app/reminders" className="text-xs font-medium text-accent-600 hover:text-accent-700">
          Send reminders
        </Link>
      </CardHeader>
      <CardBody className="p-0">
        {periods.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={CheckCircle2} title="Everyone is paid up" description="No outstanding tuition this month." />
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {periods.map((p) => (
              <li key={p.id} className="flex items-center justify-between px-5 py-3">
                <div>
                  <Link to={`/app/students/${p.students?.id}`} className="text-sm font-medium text-gray-900 hover:text-accent-600">
                    {p.students?.full_name}
                  </Link>
                  <p className="text-xs text-gray-400">
                    {formatCurrency(Number(p.tuition_amount) - Number(p.amount_paid), currency)} remaining
                  </p>
                </div>
                <StatusBadge status={p.status} />
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  )
}

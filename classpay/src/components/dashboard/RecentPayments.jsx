import { Link } from 'react-router-dom'
import { Card, CardBody, CardHeader, CardTitle } from '../ui/Card'
import { EmptyState } from '../ui/EmptyState'
import { Receipt } from 'lucide-react'
import { useLocale } from '../../context/LocaleContext'
import { useOrg } from '../../context/OrgContext'
import { formatCurrency } from '../../lib/currency'

export function RecentPayments({ payments }) {
  const { t } = useLocale()
  const { organization } = useOrg()
  const currency = organization?.currency ?? 'UZS'

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('dashboard.recentPayments')}</CardTitle>
        <Link to="/app/payments" className="text-xs font-medium text-accent-600 hover:text-accent-700">
          View all
        </Link>
      </CardHeader>
      <CardBody className="p-0">
        {payments.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={Receipt} title="No payments yet" description="Recorded payments will show up here." />
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between px-5 py-3">
                <div>
                  <p className="text-sm font-medium text-gray-900">{p.students?.full_name}</p>
                  <p className="text-xs text-gray-400">{new Date(p.payment_date).toLocaleDateString()}</p>
                </div>
                <span className="text-sm font-semibold text-emerald-600">{formatCurrency(p.amount, currency)}</span>
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  )
}

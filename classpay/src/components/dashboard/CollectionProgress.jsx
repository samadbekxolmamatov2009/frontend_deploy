import { Card, CardBody, CardHeader, CardTitle } from '../ui/Card'
import { useLocale } from '../../context/LocaleContext'
import { useOrg } from '../../context/OrgContext'
import { formatCurrency } from '../../lib/currency'

export function CollectionProgress({ collected, expected }) {
  const { t } = useLocale()
  const { organization } = useOrg()
  const currency = organization?.currency ?? 'UZS'
  const pct = expected > 0 ? Math.min(Math.round((collected / expected) * 100), 100) : 0

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('dashboard.collectionProgress')}</CardTitle>
      </CardHeader>
      <CardBody>
        <div className="flex items-end justify-between">
          <span className="text-2xl font-semibold text-gray-900">{pct}%</span>
          <span className="text-sm text-gray-500">
            {formatCurrency(collected, currency)} / {formatCurrency(expected, currency)}
          </span>
        </div>
        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
          <div className="h-full rounded-full bg-accent-500 transition-all" style={{ width: `${pct}%` }} />
        </div>
      </CardBody>
    </Card>
  )
}

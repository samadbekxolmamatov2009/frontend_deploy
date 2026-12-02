import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card, CardBody, CardHeader, CardTitle } from '../ui/Card'
import { useLocale } from '../../context/LocaleContext'
import { periodLabel } from '../../lib/period'
import { formatCurrency } from '../../lib/currency'
import { useOrg } from '../../context/OrgContext'

export function RevenueChart({ data }) {
  const { t } = useLocale()
  const { organization } = useOrg()
  const currency = organization?.currency ?? 'UZS'

  const chartData = data.map((d) => ({ ...d, label: periodLabel(d.period).slice(0, 3) }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('dashboard.revenueChart')}</CardTitle>
      </CardHeader>
      <CardBody>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4f6ef7" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#4f6ef7" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#9ca3af' }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#9ca3af' }} width={40} />
              <Tooltip
                formatter={(value) => formatCurrency(value, currency)}
                contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb', fontSize: 13 }}
              />
              <Area type="monotone" dataKey="revenue" stroke="#4f6ef7" strokeWidth={2} fill="url(#revenueFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardBody>
    </Card>
  )
}

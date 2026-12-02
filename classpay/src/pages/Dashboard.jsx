import { useEffect, useState } from 'react'
import { Users, UserCheck, UsersRound, Wallet, AlertTriangle, CalendarCheck } from 'lucide-react'
import { PageHeader } from '../components/ui/PageHeader'
import { SkeletonCard } from '../components/ui/Skeleton'
import { StatCard } from '../components/dashboard/StatCard'
import { RevenueChart } from '../components/dashboard/RevenueChart'
import { CollectionProgress } from '../components/dashboard/CollectionProgress'
import { RecentPayments } from '../components/dashboard/RecentPayments'
import { OverdueList } from '../components/dashboard/OverdueList'
import { TodayAttendance } from '../components/dashboard/TodayAttendance'
import { QuickActions } from '../components/dashboard/QuickActions'
import { useOrg } from '../context/OrgContext'
import { useLocale } from '../context/LocaleContext'
import { useAsync } from '../hooks/useAsync'
import { getDashboardStats, getMonthlyRevenueSeries } from '../services/dashboard'
import { listOverdueStudents, listRecentPayments } from '../services/payments'
import { formatCurrency } from '../lib/currency'

export default function Dashboard() {
  const { organization } = useOrg()
  const { t } = useLocale()
  const currency = organization?.currency ?? 'UZS'
  const [tick, setTick] = useState(0)

  const { data: stats, loading: statsLoading } = useAsync(
    () => getDashboardStats(organization.id),
    [organization.id, tick]
  )
  const { data: revenueSeries, loading: revenueLoading } = useAsync(
    () => getMonthlyRevenueSeries(organization.id),
    [organization.id, tick]
  )
  const { data: recentPayments, loading: paymentsLoading } = useAsync(
    () => listRecentPayments(organization.id),
    [organization.id, tick]
  )
  const { data: overdue, loading: overdueLoading } = useAsync(
    () => listOverdueStudents(organization.id),
    [organization.id, tick]
  )

  useEffect(() => {
    const onFocus = () => setTick((v) => v + 1)
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [])

  const loading = statsLoading && !stats

  return (
    <div>
      <PageHeader title={`${t('dashboard.greeting')}, ${organization?.name ?? ''}`} />

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard label={t('dashboard.totalStudents')} value={stats.totalStudents} icon={Users} />
          <StatCard label={t('dashboard.activeStudents')} value={stats.activeStudents} icon={UserCheck} tone="positive" />
          <StatCard label={t('dashboard.totalGroups')} value={stats.totalGroups} icon={UsersRound} />
          <StatCard
            label={t('dashboard.collectedThisMonth')}
            value={formatCurrency(stats.collectedThisMonth, currency)}
            icon={Wallet}
            tone="positive"
          />
          <StatCard
            label={t('dashboard.outstanding')}
            value={formatCurrency(stats.outstanding, currency)}
            icon={AlertTriangle}
            tone="warning"
          />
          <StatCard label={t('dashboard.attendanceRate')} value={`${stats.attendanceRate}%`} icon={CalendarCheck} />
        </div>
      )}

      <div className="mt-6">
        <QuickActions />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">{!revenueLoading && revenueSeries && <RevenueChart data={revenueSeries} />}</div>
        <div>{!loading && stats && <CollectionProgress collected={stats.collectedThisMonth} expected={stats.expectedThisMonth} />}</div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div>{!paymentsLoading && recentPayments && <RecentPayments payments={recentPayments} />}</div>
        <div>{!overdueLoading && overdue && <OverdueList periods={overdue} />}</div>
        <div>{!loading && stats && <TodayAttendance summary={stats.todayAttendance} />}</div>
      </div>
    </div>
  )
}

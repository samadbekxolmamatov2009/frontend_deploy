import { NavLink } from 'react-router-dom'
import { GraduationCap } from 'lucide-react'
import { cn } from '../../lib/cn'
import { useLocale } from '../../context/LocaleContext'
import { useOrg } from '../../context/OrgContext'
import { navItems } from './navItems'

export function Sidebar() {
  const { t } = useLocale()
  const { organization } = useOrg()

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-gray-200 bg-white lg:flex">
      <div className="flex h-16 items-center gap-2 border-b border-gray-100 px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-500 text-white">
          <GraduationCap className="h-5 w-5" />
        </div>
        <span className="text-base font-semibold text-gray-900">{t('common.appName')}</span>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive ? 'bg-accent-50 text-accent-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              )
            }
          >
            <item.icon className="h-5 w-5" />
            {t(item.label)}
          </NavLink>
        ))}
      </nav>

      {organization && (
        <div className="border-t border-gray-100 px-4 py-4">
          <p className="truncate text-sm font-medium text-gray-900">{organization.name}</p>
          <p className="mt-0.5 text-xs capitalize text-gray-400">{organization.plan} plan</p>
        </div>
      )}
    </aside>
  )
}

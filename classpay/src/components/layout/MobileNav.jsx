import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { Menu, X, GraduationCap, LogOut } from 'lucide-react'
import { cn } from '../../lib/cn'
import { useLocale } from '../../context/LocaleContext'
import { useAuth } from '../../context/AuthContext'
import { navItems } from './navItems'

export function MobileNav() {
  const [open, setOpen] = useState(false)
  const { t } = useLocale()
  const { signOut } = useAuth()

  return (
    <div className="flex items-center lg:hidden">
      <button
        onClick={() => setOpen(true)}
        className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-gray-900/40" onClick={() => setOpen(false)} />
          <div className="relative z-10 flex h-full w-72 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-gray-100 px-4">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-500 text-white">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <span className="font-semibold text-gray-900">{t('common.appName')}</span>
              </div>
              <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium',
                      isActive ? 'bg-accent-50 text-accent-700' : 'text-gray-600 hover:bg-gray-50'
                    )
                  }
                >
                  <item.icon className="h-5 w-5" />
                  {t(item.label)}
                </NavLink>
              ))}
            </nav>
            <div className="border-t border-gray-100 p-3">
              <button
                onClick={signOut}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-5 w-5" />
                {t('nav.logout')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

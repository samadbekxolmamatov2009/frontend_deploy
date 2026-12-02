import { useState } from 'react'
import { Globe, LogOut, ChevronDown } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useLocale } from '../../context/LocaleContext'
import { MobileNav } from './MobileNav'

export function Topbar() {
  const { user, signOut } = useAuth()
  const { locale, setLocale } = useLocale()
  const [menuOpen, setMenuOpen] = useState(false)

  const initial = (user?.email ?? '?').charAt(0).toUpperCase()

  return (
    <header className="flex h-16 items-center justify-between border-b border-gray-200 bg-white px-4 lg:px-6">
      <MobileNav />
      <div className="flex flex-1 items-center justify-end gap-2">
        <button
          onClick={() => setLocale(locale === 'en' ? 'uz' : 'en')}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100"
        >
          <Globe className="h-4 w-4" />
          {locale.toUpperCase()}
        </button>

        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-gray-100"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-100 text-sm font-semibold text-accent-700">
              {initial}
            </span>
            <ChevronDown className="h-4 w-4 text-gray-400" />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 z-20 mt-2 w-56 rounded-xl border border-gray-100 bg-white p-1.5 shadow-lg">
                <div className="px-3 py-2 text-xs text-gray-400">{user?.email}</div>
                <button
                  onClick={signOut}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                  Log out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

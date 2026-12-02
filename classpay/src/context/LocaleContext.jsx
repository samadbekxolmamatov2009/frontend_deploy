import { createContext, useContext, useMemo, useState, useCallback, useEffect } from 'react'
import en from '../lib/i18n/en'
import uz from '../lib/i18n/uz'

const DICTS = { en, uz }
const LocaleContext = createContext(null)

function getNested(obj, path) {
  return path.split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : null), obj)
}

export function LocaleProvider({ children }) {
  const [locale, setLocaleState] = useState(() => localStorage.getItem('classpay_locale') || 'en')

  useEffect(() => {
    localStorage.setItem('classpay_locale', locale)
  }, [locale])

  const setLocale = useCallback((next) => {
    if (DICTS[next]) setLocaleState(next)
  }, [])

  const t = useCallback(
    (key) => {
      const dict = DICTS[locale] || DICTS.en
      const value = getNested(dict, key)
      if (value === null) return getNested(DICTS.en, key) || key
      return value
    },
    [locale]
  )

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t])

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export function useLocale() {
  const ctx = useContext(LocaleContext)
  if (!ctx) throw new Error('useLocale must be used within LocaleProvider')
  return ctx
}

// Payment periods are tracked as "YYYY-MM" strings so Jan/Feb/Mar are distinct rows.
export function currentPeriod() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export function periodLabel(period, locale = 'en-US') {
  if (!period) return ''
  const [year, month] = period.split('-').map(Number)
  const date = new Date(year, month - 1, 1)
  return date.toLocaleDateString(locale, { month: 'long', year: 'numeric' })
}

export function shiftPeriod(period, delta) {
  const [year, month] = period.split('-').map(Number)
  const date = new Date(year, month - 1 + delta, 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function monthsBetween(startPeriod, endPeriod) {
  const periods = []
  let cursor = startPeriod
  let guard = 0
  while (cursor <= endPeriod && guard < 240) {
    periods.push(cursor)
    cursor = shiftPeriod(cursor, 1)
    guard += 1
  }
  return periods
}

export function formatCurrency(amount, currency = 'UZS', locale = 'en-US') {
  const value = Number(amount ?? 0)
  try {
    if (currency === 'UZS') {
      return `${new Intl.NumberFormat('en-US').format(Math.round(value))} UZS`
    }
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(value)
  } catch {
    return `${value} ${currency}`
  }
}

export function formatNumber(value) {
  return new Intl.NumberFormat('en-US').format(Number(value ?? 0))
}

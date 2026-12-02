export const PLAN_LIMITS = {
  free: { students: 20, groups: 2, label: 'Free' },
  starter: { students: 100, groups: Infinity, label: 'Starter' },
  pro: { students: 300, groups: Infinity, label: 'Pro' },
}

export const PLAN_FEATURES = {
  free: ['Up to 20 active students', '2 groups', 'Basic attendance', 'Basic payment tracking'],
  starter: ['Up to 100 active students', 'Unlimited groups', 'Payment reports', 'CSV export'],
  pro: [
    'Up to 300 active students',
    'Advanced reports',
    'Multiple staff accounts',
    'Payment reminders',
    'Full attendance analytics',
  ],
}

export const CURRENCIES = [
  { code: 'UZS', label: "UZS — O'zbek so'mi" },
  { code: 'USD', label: 'USD — US Dollar' },
  { code: 'EUR', label: 'EUR — Euro' },
  { code: 'RUB', label: 'RUB — Russian Ruble' },
  { code: 'KZT', label: 'KZT — Kazakhstani Tenge' },
]

export const PAYMENT_METHODS = ['cash', 'bank_transfer', 'card', 'other']

export const PAYMENT_STATUSES = ['unpaid', 'partially_paid', 'paid']

export const ATTENDANCE_STATUSES = ['present', 'absent', 'late', 'excused']

export const STUDENT_STATUSES = ['active', 'archived']

export const GROUP_STATUSES = ['active', 'archived']

export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

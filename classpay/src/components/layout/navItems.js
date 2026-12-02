import {
  LayoutDashboard,
  Users,
  UsersRound,
  Wallet,
  CalendarCheck,
  BarChart3,
  BellRing,
  Settings,
  Tag,
} from 'lucide-react'

export const navItems = [
  { to: '/app', label: 'nav.dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/students', label: 'nav.students', icon: Users },
  { to: '/app/groups', label: 'nav.groups', icon: UsersRound },
  { to: '/app/payments', label: 'nav.payments', icon: Wallet },
  { to: '/app/attendance', label: 'nav.attendance', icon: CalendarCheck },
  { to: '/app/reports', label: 'nav.reports', icon: BarChart3 },
  { to: '/app/reminders', label: 'nav.reminders', icon: BellRing },
  { to: '/app/settings', label: 'nav.settings', icon: Settings },
  { to: '/app/pricing', label: 'nav.pricing', icon: Tag },
]

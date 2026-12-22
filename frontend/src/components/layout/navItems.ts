import {
  ArrowLeftRight,
  ChartColumn,
  FileChartColumn,
  LayoutDashboard,
  PiggyBank,
  Tags,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

type NavItem = { to: string; label: string; icon: LucideIcon }

export const userNav: NavItem[] = [
  { to: '/dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { to: '/transactions', label: 'Giao dịch', icon: ArrowLeftRight },
  { to: '/budgets', label: 'Ngân sách', icon: Wallet },
  { to: '/goals', label: 'Tiết kiệm', icon: PiggyBank },
  { to: '/reports', label: 'Báo cáo', icon: ChartColumn },
  { to: '/categories', label: 'Danh mục', icon: Tags },
]

export const adminNav: NavItem[] = [
  { to: '/admin', label: 'Tổng quan', icon: LayoutDashboard },
  { to: '/admin/users', label: 'Người dùng', icon: Users },
  { to: '/admin/categories', label: 'Danh mục', icon: Tags },
  { to: '/admin/reports', label: 'Báo cáo', icon: FileChartColumn },
]

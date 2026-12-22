import type { GroupBy, Role, TxnType, UserStatus } from './common'

export type AdminUser = {
  id: number
  email: string
  fullName: string
  role: Role
  status: UserStatus
  createdAt: string
}

export type AdminUserDetail = AdminUser & {
  transactionCount: number
  lastActivityDate: string | null
}

export type AdminUsersParams = {
  q?: string
  status?: UserStatus
  page?: number
  size?: number
}

export type CreateAdminCategoryRequest = {
  name: string
  type: TxnType
  icon: string
}

export type UpdateAdminCategoryRequest = {
  name: string
  icon: string
  hidden: boolean
}

export type AdminOverview = {
  totalUsers: number
  activeUsers: number
  totalTransactions: number
  newUsersThisMonth: number
  transactionsThisMonth: number
}

export type AdminReportPoint = {
  period: string
  newUsers: number
  transactionCount: number
  totalIncome: number
  totalExpense: number
}

export type AdminReportParams = {
  from: string
  to: string
  groupBy: GroupBy
}

import type { Role, TxnType, UserStatus } from './common'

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

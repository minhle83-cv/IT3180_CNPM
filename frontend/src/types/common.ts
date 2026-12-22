// Kiểu dùng chung, khớp docs/api.md mục 1 và 2. Kiểu riêng của module đặt ở file khác trong thư mục này.

export type Role = 'USER' | 'ADMIN'
export type UserStatus = 'ACTIVE' | 'LOCKED' | 'DELETED'
export type TxnType = 'INCOME' | 'EXPENSE'
export type AlertLevel = 'NORMAL' | 'NEAR' | 'OVER'
export type GoalStatus = 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE'
export type NotificationType = 'BUDGET_NEAR' | 'BUDGET_OVER' | 'GOAL_COMPLETED'
export type GroupBy = 'DAY' | 'MONTH'

export type Page<T> = { items: T[]; page: number; size: number; totalItems: number; totalPages: number }

export type User = {
  id: number
  email: string
  fullName: string
  role: Role
  alertThreshold: number
  createdAt: string
}

export type CategoryRef = { id: number; name: string; icon: string }
export type Category = CategoryRef & { type: TxnType; system: boolean; hidden: boolean; protected: boolean }

export type Transaction = {
  id: number
  type: TxnType
  amount: number
  txnDate: string
  note: string | null
  category: CategoryRef
}

/** categoryName = null nghĩa là ngân sách tổng. */
export type BudgetAlert = {
  budgetId: number
  level: 'NEAR' | 'OVER'
  categoryName: string | null
  spent: number
  limitAmount: number
  message: string
}

/** category = null nghĩa là ngân sách tổng. */
export type Budget = {
  id: number
  month: number
  year: number
  category: CategoryRef | null
  limitAmount: number
  spent: number
  remaining: number
  percent: number
  level: AlertLevel
}

export type Goal = {
  id: number
  name: string
  targetAmount: number
  currentAmount: number
  remaining: number
  percent: number
  deadline: string
  status: GoalStatus
  monthlySuggestion: number
}

export type Notification = {
  id: number
  type: NotificationType
  message: string
  read: boolean
  createdAt: string
}

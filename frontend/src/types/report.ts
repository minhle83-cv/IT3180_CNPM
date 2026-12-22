import type { CategoryRef } from './common'

export type DateRangeParams = {
  from: string
  to: string
}

export type ReportPeriodTotals = {
  income: number
  expense: number
  balance: number
}

export type ReportSummary = ReportPeriodTotals & {
  previous: ReportPeriodTotals
  incomeChangePercent: number | null
  expenseChangePercent: number | null
}

export type CategoryBreakdownItem = {
  category: CategoryRef
  amount: number
  percent: number
}

export type TrendPoint = {
  period: string
  income: number
  expense: number
}

export type SpendingForecast = {
  spent: number
  forecast: number
  daysPassed: number
  daysInMonth: number
}

export type InsightCommentCode = 'EXPENSE_OVER_INCOME' | 'EXPENSE_INCREASED' | 'CATEGORY_DOMINANT'

export type InsightComment = {
  code: InsightCommentCode
  message: string
}

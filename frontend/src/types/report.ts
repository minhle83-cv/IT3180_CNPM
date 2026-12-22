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

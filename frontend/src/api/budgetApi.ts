import type { Budget, BudgetAlert } from '../types/common'
import { request } from './axiosClient'

export type BudgetPeriod = { month: number; year: number }

type CreateBudget = BudgetPeriod & { categoryId: number | null; limitAmount: number }
type BudgetChange = { budget: Budget; alerts: BudgetAlert[] }
type BudgetCopy = { budgets: Budget[]; alerts: BudgetAlert[] }

export const budgetApi = {
  list: (month: number, year: number) => request<Budget[]>({ url: '/budgets', params: { month, year } }),
  create: (data: CreateBudget) => request<BudgetChange>({ url: '/budgets', method: 'POST', data }),
  update: (id: number, limitAmount: number) =>
    request<BudgetChange>({ url: `/budgets/${id}`, method: 'PUT', data: { limitAmount } }),
  delete: (id: number) => request<void>({ url: `/budgets/${id}`, method: 'DELETE' }),
  copy: (data: BudgetPeriod) => request<BudgetCopy>({ url: '/budgets/copy', method: 'POST', data }),
}

import type { Budget } from '../types/common'
import { request } from './axiosClient'

// Đạt phụ trách, bổ sung các hàm còn lại theo docs/api.md mục 7.
export const budgetApi = {
  list: (month: number, year: number) => request<Budget[]>({ url: '/budgets', params: { month, year } }),
}

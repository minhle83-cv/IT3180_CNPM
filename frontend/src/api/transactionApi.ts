import type { Page, Transaction, TxnType } from '../types/common'
import { request } from './axiosClient'

export type TransactionFilter = {
  month?: number
  year?: number
  from?: string
  to?: string
  type?: TxnType
  categoryId?: number
  q?: string
  page?: number
  size?: number
}

// Minh phụ trách, bổ sung các hàm còn lại theo docs/api.md mục 6.
export const transactionApi = {
  list: (params: TransactionFilter = {}) =>
    request<Page<Transaction> & { totalIncome: number; totalExpense: number }>({ url: '/transactions', params }),
}

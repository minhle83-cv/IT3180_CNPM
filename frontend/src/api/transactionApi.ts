import type { BudgetAlert, Page, Transaction, TxnType } from '../types/common'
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

export type TransactionListResult = Page<Transaction> & {
  totalIncome: number
  totalExpense: number
}

export type TransactionInput = {
  type: TxnType
  amount: number
  categoryId: number
  txnDate: string
  note?: string | null
}

export type TransactionChangeResult = {
  transaction: Transaction
  alerts: BudgetAlert[]
}

export const transactionApi = {
  list: (params: TransactionFilter = {}) =>
    request<TransactionListResult>({ url: '/transactions', params }),
  get: (id: number) => request<Transaction>({ url: `/transactions/${id}` }),
  create: (data: TransactionInput) =>
    request<TransactionChangeResult>({ url: '/transactions', method: 'POST', data }),
  update: (id: number, data: TransactionInput) =>
    request<TransactionChangeResult>({ url: `/transactions/${id}`, method: 'PUT', data }),
  remove: (id: number) => request<void>({ url: `/transactions/${id}`, method: 'DELETE' }),
}

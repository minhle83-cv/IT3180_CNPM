import type { Category, TxnType } from '../types/common'
import { request } from './axiosClient'

export type CategoryListParams = {
  type?: TxnType
  includeHidden?: boolean
}

export type CategoryCreateInput = {
  name: string
  type: TxnType
  icon: string
}

export type CategoryUpdateInput = {
  name: string
  icon: string
  hidden: boolean
}

export const categoryApi = {
  list: (params: CategoryListParams = {}) =>
    request<Category[]>({ url: '/categories', params }),
  create: (data: CategoryCreateInput) =>
    request<Category>({ url: '/categories', method: 'POST', data }),
  update: (id: number, data: CategoryUpdateInput) =>
    request<Category>({ url: `/categories/${id}`, method: 'PUT', data }),
  hide: (id: number) => request<void>({ url: `/categories/${id}`, method: 'DELETE' }),
}

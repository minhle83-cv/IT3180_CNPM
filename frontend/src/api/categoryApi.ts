import type { Category, TxnType } from '../types/common'
import { request } from './axiosClient'

// Minh phụ trách, bổ sung các hàm còn lại theo docs/api.md mục 5.
export const categoryApi = {
  list: (params: { type?: TxnType; includeHidden?: boolean } = {}) =>
    request<Category[]>({ url: '/categories', params }),
}

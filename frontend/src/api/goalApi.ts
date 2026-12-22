import type { Goal } from '../types/common'
import { request } from './axiosClient'

// Quân phụ trách, bổ sung các hàm còn lại theo docs/api.md mục 9.
export const goalApi = {
  list: () => request<Goal[]>({ url: '/goals' }),
}

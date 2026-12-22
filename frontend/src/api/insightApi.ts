import type { CategoryRef, TxnType } from '../types/common'
import { request } from './axiosClient'

export type CategorySuggestion = {
  category: CategoryRef | null
}

export const insightApi = {
  suggestCategory: (type: TxnType, note: string) =>
    request<CategorySuggestion>({
      url: '/insights/category-suggestion',
      params: { type, note },
    }),
}

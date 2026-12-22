import type { GroupBy, TxnType } from '../types/common'
import type {
  CategoryBreakdownItem,
  DateRangeParams,
  InsightComment,
  ReportSummary,
  SpendingForecast,
  TrendPoint,
} from '../types/report'
import { request } from './axiosClient'

export const reportApi = {
  summary: (params: DateRangeParams) =>
    request<ReportSummary>({ url: '/reports/summary', params }),
  byCategory: (params: DateRangeParams & { type?: TxnType }) =>
    request<CategoryBreakdownItem[]>({ url: '/reports/by-category', params }),
  trend: (params: DateRangeParams & { groupBy: GroupBy }) =>
    request<TrendPoint[]>({ url: '/reports/trend', params }),
  forecast: () => request<SpendingForecast>({ url: '/insights/forecast' }),
  comments: (params: DateRangeParams) =>
    request<InsightComment[]>({ url: '/insights/comments', params }),
}

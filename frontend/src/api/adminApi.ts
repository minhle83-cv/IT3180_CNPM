import type {
  AdminOverview,
  AdminReportParams,
  AdminReportPoint,
  AdminUser,
  AdminUserDetail,
  AdminUsersParams,
  CreateAdminCategoryRequest,
  UpdateAdminCategoryRequest,
} from '../types/admin'
import type { Category, Page } from '../types/common'
import { request, requestFile } from './axiosClient'

export const adminApi = {
  listUsers: (params: AdminUsersParams = {}) =>
    request<Page<AdminUser>>({ url: '/admin/users', params }),
  getUserDetail: (id: number) =>
    request<AdminUserDetail>({ url: `/admin/users/${id}` }),
  updateUserStatus: (id: number, status: 'ACTIVE' | 'LOCKED') =>
    request<AdminUserDetail>({ method: 'PATCH', url: `/admin/users/${id}/status`, data: { status } }),
  deleteUser: (id: number) =>
    request<void>({ method: 'DELETE', url: `/admin/users/${id}` }),
  listCategories: () =>
    request<Category[]>({ url: '/admin/categories' }),
  createCategory: (data: CreateAdminCategoryRequest) =>
    request<Category>({ method: 'POST', url: '/admin/categories', data }),
  updateCategory: (id: number, data: UpdateAdminCategoryRequest) =>
    request<Category>({ method: 'PUT', url: `/admin/categories/${id}`, data }),
  hideCategory: (id: number) =>
    request<void>({ method: 'DELETE', url: `/admin/categories/${id}` }),
  getOverview: () =>
    request<AdminOverview>({ url: '/admin/overview' }),
  getReports: (params: AdminReportParams) =>
    request<AdminReportPoint[]>({ url: '/admin/reports', params }),
  exportReportsCsv: (params: AdminReportParams) =>
    requestFile({ url: '/admin/reports/export', params }),
}

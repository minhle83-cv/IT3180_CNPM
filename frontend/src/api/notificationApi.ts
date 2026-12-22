import { request } from './axiosClient'

// Đạt phụ trách, bổ sung các hàm còn lại theo docs/api.md mục 8.
export const notificationApi = {
  unreadCount: () => request<{ count: number }>({ url: '/notifications/unread-count' }),
}

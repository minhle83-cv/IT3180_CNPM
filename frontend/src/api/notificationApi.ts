import type { Notification, Page } from '../types/common'
import { request } from './axiosClient'

export const notificationApi = {
  list: (params: { unreadOnly: boolean; page: number; size: number }) =>
    request<Page<Notification>>({ url: '/notifications', params }),
  unreadCount: () => request<{ count: number }>({ url: '/notifications/unread-count' }),
  markRead: (id: number) => request<Notification>({ url: `/notifications/${id}/read`, method: 'PATCH' }),
  markAllRead: () => request<{ updated: number }>({ url: '/notifications/read-all', method: 'PATCH' }),
}

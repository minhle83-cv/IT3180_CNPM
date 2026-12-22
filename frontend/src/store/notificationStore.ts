import { create } from 'zustand'
import { notificationApi } from '../api/notificationApi'

type NotificationState = {
  unread: number
  refresh: () => Promise<void>
}

export const useNotificationStore = create<NotificationState>()((set) => ({
  unread: 0,
  refresh: async () => {
    try {
      const { count } = await notificationApi.unreadCount()
      set({ unread: count })
    } catch {
      // Số trên chuông chỉ là thông tin phụ, lỗi thì giữ số cũ, không làm phiền người dùng.
    }
  },
}))

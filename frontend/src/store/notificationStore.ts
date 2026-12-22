import { create } from 'zustand'
import { notificationApi } from '../api/notificationApi'
import type { Notification } from '../types/common'
import { useAuthStore } from './authStore'

type NotificationState = {
  unread: number
  refresh: () => Promise<void>
  markRead: (id: number) => Promise<Notification>
  markAllRead: () => Promise<{ updated: number }>
}

export const useNotificationStore = create<NotificationState>()((set, get) => {
  let session = 0
  let latestRefresh = 0
  let pendingWrites = 0

  useAuthStore.subscribe((state, previous) => {
    if (state.user?.id === previous.user?.id) return
    session += 1
    latestRefresh += 1
    pendingWrites = 0
    set({ unread: 0 })
  })

  async function changeReadStatus<T>(write: () => Promise<T>, countRead?: (result: T) => number) {
    const currentSession = session
    // Phản hồi đếm bắt đầu trước thao tác ghi có thể chứa số chưa đọc cũ.
    latestRefresh += 1
    pendingWrites += 1
    try {
      const result = await write()
      if (currentSession === session && countRead) {
        set((state) => ({ unread: Math.max(0, state.unread - countRead(result)) }))
      }
      return result
    } finally {
      if (currentSession === session) {
        pendingWrites -= 1
        if (pendingWrites === 0) void get().refresh()
      }
    }
  }

  return {
    unread: 0,
    refresh: async () => {
      if (pendingWrites > 0) return
      const refresh = ++latestRefresh
      try {
        const { count } = await notificationApi.unreadCount()
        if (refresh === latestRefresh) set({ unread: count })
      } catch {
        // Giữ số đã biết khi yêu cầu đếm tạm thời không thành công.
      }
    },
    // PATCH một mục trả read=true kể cả khi mục đó đã được đọc từ trước.
    markRead: (id) => changeReadStatus(() => notificationApi.markRead(id)),
    markAllRead: () => changeReadStatus(notificationApi.markAllRead, ({ updated }) => updated),
  }
})

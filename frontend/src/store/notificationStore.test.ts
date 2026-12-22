import { beforeEach, expect, it, vi } from 'vitest'
import { notificationApi } from '../api/notificationApi'
import type { Notification, User } from '../types/common'
import { useAuthStore } from './authStore'
import { useNotificationStore } from './notificationStore'

vi.mock('../api/notificationApi', () => ({
  notificationApi: { unreadCount: vi.fn(), markRead: vi.fn(), markAllRead: vi.fn() },
}))

vi.mock('./authStore', async () => {
  const { create } = await import('zustand')
  return { useAuthStore: create<{ user: User | null }>()(() => ({ user: null })) }
})

const user: User = { id: 1, role: 'USER', email: 'user@example.test', fullName: 'Người dùng thử', alertThreshold: 80, createdAt: '' }
const item: Notification = { id: 42, type: 'BUDGET_NEAR', message: 'Gần chạm hạn mức', read: true, createdAt: '' }
const store = useNotificationStore.getState

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => { resolve = done })
  return { promise, resolve }
}

beforeEach(() => {
  vi.resetAllMocks()
  useAuthStore.setState({ user: null })
  useAuthStore.setState({ user })
})

it('giữ phản hồi đếm mới nhất và giữ số cũ khi đếm thất bại', async () => {
  const first = deferred<{ count: number }>()
  vi.mocked(notificationApi.unreadCount).mockReturnValueOnce(first.promise).mockResolvedValueOnce({ count: 3 })
  const oldRefresh = store().refresh()
  await store().refresh()
  first.resolve({ count: 7 })
  await oldRefresh
  expect(store().unread).toBe(3)

  vi.mocked(notificationApi.unreadCount).mockRejectedValueOnce(new Error('Mất kết nối'))
  await store().refresh()
  expect(store().unread).toBe(3)
})

it('giảm số chưa đọc ngay sau khi PATCH thành công và bỏ phản hồi đếm từ trước khi ghi', async () => {
  const stale = deferred<{ count: number }>()
  const reconciliation = deferred<{ count: number }>()
  vi.mocked(notificationApi.unreadCount)
    .mockResolvedValueOnce({ count: 3 })
    .mockReturnValueOnce(stale.promise)
    .mockReturnValueOnce(reconciliation.promise)
  vi.mocked(notificationApi.markRead).mockResolvedValueOnce(item)
  await store().refresh()
  const oldRefresh = store().refresh()

  await store().markRead(42)
  expect(store().unread).toBe(2)
  stale.resolve({ count: 3 })
  await oldRefresh
  expect(store().unread).toBe(2)

  reconciliation.resolve({ count: 4 })
  await reconciliation.promise
  expect(store().unread).toBe(4)
})

it('dùng số lượng cập nhật từ máy chủ khi đánh dấu tất cả, kể cả khi gọi lặp', async () => {
  vi.mocked(notificationApi.unreadCount).mockResolvedValueOnce({ count: 2 }).mockRejectedValue(new Error('Mất kết nối'))
  vi.mocked(notificationApi.markAllRead).mockResolvedValueOnce({ updated: 4 }).mockResolvedValueOnce({ updated: 0 })
  await store().refresh()
  await expect(store().markAllRead()).resolves.toEqual({ updated: 4 })
  expect(store().unread).toBe(0)
  await expect(store().markAllRead()).resolves.toEqual({ updated: 0 })
  expect(store().unread).toBe(0)
})

it('giữ số cũ khi PATCH lỗi và bỏ kết quả cũ sau khi đổi tài khoản', async () => {
  vi.mocked(notificationApi.unreadCount).mockResolvedValueOnce({ count: 5 }).mockRejectedValue(new Error('Mất kết nối'))
  vi.mocked(notificationApi.markRead).mockRejectedValueOnce(new Error('Không thể đánh dấu'))
  await store().refresh()
  await expect(store().markRead(42)).rejects.toThrow('Không thể đánh dấu')
  expect(store().unread).toBe(5)

  const previousSession = deferred<{ count: number }>()
  vi.mocked(notificationApi.unreadCount).mockReturnValueOnce(previousSession.promise).mockResolvedValueOnce({ count: 2 })
  const oldRefresh = store().refresh()
  useAuthStore.setState({ user: { ...user, id: 2 } })
  expect(store().unread).toBe(0)
  await store().refresh()
  previousSession.resolve({ count: 5 })
  await oldRefresh
  expect(store().unread).toBe(2)
})

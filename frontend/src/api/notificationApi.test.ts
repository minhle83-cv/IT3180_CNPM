import { expect, it, vi } from 'vitest'
import { request } from './axiosClient'
import { notificationApi } from './notificationApi'

vi.mock('./axiosClient', () => ({ request: vi.fn() }))

it('gọi đủ các endpoint UC09 qua API client dùng chung', async () => {
  const params = { unreadOnly: true, page: 1, size: 20 }
  await notificationApi.list(params)
  await notificationApi.unreadCount()
  await notificationApi.markRead(42)
  await notificationApi.markAllRead()

  expect(vi.mocked(request).mock.calls).toEqual([
    [{ url: '/notifications', params }],
    [{ url: '/notifications/unread-count' }],
    [{ url: '/notifications/42/read', method: 'PATCH' }],
    [{ url: '/notifications/read-all', method: 'PATCH' }],
  ])
})

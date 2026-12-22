import { renderToStaticMarkup } from 'react-dom/server'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import type { Role, User } from '../types/common'

const auth = vi.hoisted(() => ({ token: null as string | null, user: null as Partial<User> | null }))
vi.mock('../store/authStore', () => ({ useAuthStore: () => auth }))
const { default: HomeRedirect } = await import('./HomeRedirect')

/** Vẽ "/" rồi trả về phần tử mà HomeRedirect chọn. */
function home(role?: Role) {
  auth.token = role ? 'token' : null
  auth.user = role ? { role } : null
  return HomeRedirect()
}

beforeEach(() => home())

it('khách mở trang chủ thì thấy trang chào mừng, không bị chuyển hướng', async () => {
  const { default: LandingPage } = await import('../pages/landing/LandingPage')
  const router = createMemoryRouter([{ path: '/', element: <LandingPage /> }])
  expect(home().props).not.toHaveProperty('to')
  const html = renderToStaticMarkup(<RouterProvider router={router} />)
  expect(html).toContain('href="/login"')
  expect(html).toContain('href="/register"')
})

it('đã đăng nhập thì vào thẳng trang chính, không gặp lại trang chào mừng', () => {
  expect(home('USER').props).toMatchObject({ to: '/dashboard', replace: true })
  expect(home('ADMIN').props).toMatchObject({ to: '/admin', replace: true })
})

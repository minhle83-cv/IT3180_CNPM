import { expect, it, vi } from 'vitest'
import { request } from './axiosClient'
import { budgetApi } from './budgetApi'

vi.mock('./axiosClient', () => ({ request: vi.fn() }))

it('gửi đúng tuyến, tham số và payload UC07 qua API client dùng chung', async () => {
  const period = { month: 1, year: 2027 }
  const create = { ...period, limitAmount: 50_000, categoryId: null }
  await budgetApi.list(1, 2027)
  await budgetApi.create(create)
  await budgetApi.update(12, 60_000)
  await budgetApi.delete(12)
  await budgetApi.copy(period)

  expect(vi.mocked(request).mock.calls).toEqual([
    [{ url: '/budgets', params: period }],
    [{ url: '/budgets', method: 'POST', data: create }],
    [{ url: '/budgets/12', method: 'PUT', data: { limitAmount: 60_000 } }],
    [{ url: '/budgets/12', method: 'DELETE' }],
    [{ url: '/budgets/copy', method: 'POST', data: period }],
  ])
})

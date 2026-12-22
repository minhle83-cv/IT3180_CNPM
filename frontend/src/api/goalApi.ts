import type { Goal } from '../types/common'
import type { DepositInput, DepositResult, GoalDetail, GoalInput } from '../types/goal'
import { request } from './axiosClient'

export const goalApi = {
  list: () => request<Goal[]>({ url: '/goals' }),
  get: (id: number) => request<GoalDetail>({ url: `/goals/${id}` }),
  create: (data: GoalInput) => request<Goal>({ method: 'POST', url: '/goals', data }),
  update: (id: number, data: GoalInput) => request<Goal>({ method: 'PUT', url: `/goals/${id}`, data }),
  remove: (id: number) => request<void>({ method: 'DELETE', url: `/goals/${id}` }),
  deposit: (id: number, data: DepositInput) =>
    request<DepositResult>({ method: 'POST', url: `/goals/${id}/deposits`, data }),
}

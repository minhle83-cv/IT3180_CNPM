import type { User } from '../types/common'
import { request } from './axiosClient'

export type UpdateProfileRequest = {
  fullName: string
  alertThreshold: number
}

export type ChangePasswordRequest = {
  currentPassword: string
  newPassword: string
}

export type ChangePasswordResponse = {
  token: string
}

export const userApi = {
  getMe: () => request<User>({ method: 'GET', url: '/me' }),
  updateMe: (data: UpdateProfileRequest) => request<User>({ method: 'PUT', url: '/me', data }),
  changePassword: (data: ChangePasswordRequest) =>
    request<ChangePasswordResponse>({ method: 'PUT', url: '/me/password', data }),
}

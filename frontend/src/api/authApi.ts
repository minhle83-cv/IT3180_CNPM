import type { AuthResponse, LoginRequest, RegisterRequest } from '../types/auth'
import { request } from './axiosClient'

export const authApi = {
  login: (data: LoginRequest) =>
    request<AuthResponse>({ method: 'POST', url: '/auth/login', data }),
  register: (data: RegisterRequest) =>
    request<AuthResponse>({ method: 'POST', url: '/auth/register', data }),
}

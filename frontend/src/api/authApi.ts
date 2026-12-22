import type {
  AuthResponse,
  ForgotPasswordRequest,
  LoginRequest,
  MessageResponse,
  RegisterRequest,
  ResetPasswordRequest,
} from '../types/auth'
import { request } from './axiosClient'

export const authApi = {
  login: (data: LoginRequest) =>
    request<AuthResponse>({ method: 'POST', url: '/auth/login', data }),
  register: (data: RegisterRequest) =>
    request<AuthResponse>({ method: 'POST', url: '/auth/register', data }),
  forgotPassword: (data: ForgotPasswordRequest) =>
    request<MessageResponse>({ method: 'POST', url: '/auth/forgot-password', data }),
  resetPassword: (data: ResetPasswordRequest) =>
    request<MessageResponse>({ method: 'POST', url: '/auth/reset-password', data }),
}

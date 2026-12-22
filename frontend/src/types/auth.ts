import type { Role, User } from './common'

export type LoginRequest = {
  email: string
  password: string
}

export type RegisterRequest = {
  email: string
  password: string
  fullName: string
}

export type ForgotPasswordRequest = {
  email: string
}

export type ResetPasswordRequest = {
  token: string
  newPassword: string
}

export type MessageResponse = {
  message: string
}

export type AuthResponse = {
  token: string
  role: Role
  user: User
}

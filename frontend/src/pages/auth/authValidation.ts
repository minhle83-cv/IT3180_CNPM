const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const VISIBLE_ASCII_PASSWORD_REGEX = /^[\x21-\x7E]{8,64}$/
const HAS_LETTER_REGEX = /[A-Za-z]/
const HAS_DIGIT_REGEX = /[0-9]/
const INTEGER_REGEX = /^\d+$/

export type LoginFormValues = {
  email: string
  password: string
}

export type RegisterFormValues = {
  fullName: string
  email: string
  password: string
  confirmPassword: string
}

export type ForgotPasswordFormValues = {
  email: string
}

export type ResetPasswordFormValues = {
  newPassword: string
  confirmPassword: string
}

export type ProfileFormValues = {
  fullName: string
  alertThreshold: string
}

export type ChangePasswordFormValues = {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

function validateEmail(email: string): string | undefined {
  const trimmed = email.trim()
  if (!trimmed) return 'Vui lòng nhập email'
  if (trimmed.length > 150) return 'Email không được vượt quá 150 ký tự'
  if (!EMAIL_REGEX.test(trimmed)) return 'Email không đúng định dạng'
  return undefined
}

function validateFullName(fullName: string): string | undefined {
  const trimmed = fullName.trim()
  if (!trimmed) return 'Vui lòng nhập họ và tên'
  if (trimmed.length < 2 || trimmed.length > 100) return 'Họ và tên phải từ 2 đến 100 ký tự'
  return undefined
}

function validateNewPassword(password: string): string | undefined {
  if (!password) return 'Vui lòng nhập mật khẩu'
  if (!VISIBLE_ASCII_PASSWORD_REGEX.test(password)) {
    return 'Mật khẩu phải dài 8–64 ký tự ASCII không chứa khoảng trắng'
  }
  if (!HAS_LETTER_REGEX.test(password) || !HAS_DIGIT_REGEX.test(password)) {
    return 'Mật khẩu phải có ít nhất một chữ cái và một chữ số'
  }
  return undefined
}

export function validateLogin(values: LoginFormValues): Record<string, string> {
  const errors: Record<string, string> = {}

  const emailError = validateEmail(values.email)
  if (emailError) errors.email = emailError

  if (!values.password) {
    errors.password = 'Vui lòng nhập mật khẩu'
  }

  return errors
}

export function validateRegister(values: RegisterFormValues): Record<string, string> {
  const errors: Record<string, string> = {}

  const fullNameError = validateFullName(values.fullName)
  if (fullNameError) errors.fullName = fullNameError

  const emailError = validateEmail(values.email)
  if (emailError) errors.email = emailError

  const passwordError = validateNewPassword(values.password)
  if (passwordError) errors.password = passwordError

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Vui lòng xác nhận mật khẩu'
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Mật khẩu xác nhận không khớp'
  }

  return errors
}

export function validateForgotPassword(values: ForgotPasswordFormValues): Record<string, string> {
  const errors: Record<string, string> = {}

  const emailError = validateEmail(values.email)
  if (emailError) errors.email = emailError

  return errors
}

export function validateResetPassword(values: ResetPasswordFormValues): Record<string, string> {
  const errors: Record<string, string> = {}

  const passwordError = validateNewPassword(values.newPassword)
  if (passwordError) errors.newPassword = passwordError

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Vui lòng xác nhận mật khẩu mới'
  } else if (values.confirmPassword !== values.newPassword) {
    errors.confirmPassword = 'Mật khẩu xác nhận không khớp'
  }

  return errors
}

export function validateProfile(values: ProfileFormValues): Record<string, string> {
  const errors: Record<string, string> = {}

  const fullNameError = validateFullName(values.fullName)
  if (fullNameError) errors.fullName = fullNameError

  const thresholdText = values.alertThreshold.trim()
  if (!thresholdText) {
    errors.alertThreshold = 'Vui lòng nhập ngưỡng cảnh báo'
  } else if (!INTEGER_REGEX.test(thresholdText)) {
    errors.alertThreshold = 'Ngưỡng cảnh báo phải là số nguyên từ 1 đến 99'
  } else {
    const threshold = Number(thresholdText)
    if (threshold < 1 || threshold > 99) {
      errors.alertThreshold = 'Ngưỡng cảnh báo phải từ 1 đến 99%'
    }
  }

  return errors
}

export function validateChangePassword(values: ChangePasswordFormValues): Record<string, string> {
  const errors: Record<string, string> = {}

  if (!values.currentPassword) {
    errors.currentPassword = 'Vui lòng nhập mật khẩu hiện tại'
  }

  const newPasswordError = validateNewPassword(values.newPassword)
  if (newPasswordError) errors.newPassword = newPasswordError

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Vui lòng xác nhận mật khẩu mới'
  } else if (values.confirmPassword !== values.newPassword) {
    errors.confirmPassword = 'Mật khẩu xác nhận không khớp'
  }

  return errors
}

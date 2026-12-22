const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const VISIBLE_ASCII_PASSWORD_REGEX = /^[\x21-\x7E]{8,64}$/
const HAS_LETTER_REGEX = /[A-Za-z]/
const HAS_DIGIT_REGEX = /[0-9]/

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

function validateEmail(email: string): string | undefined {
  const trimmed = email.trim()
  if (!trimmed) return 'Vui lòng nhập email'
  if (trimmed.length > 150) return 'Email không được vượt quá 150 ký tự'
  if (!EMAIL_REGEX.test(trimmed)) return 'Email không đúng định dạng'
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

  const fullName = values.fullName.trim()
  if (!fullName) {
    errors.fullName = 'Vui lòng nhập họ và tên'
  } else if (fullName.length < 2 || fullName.length > 100) {
    errors.fullName = 'Họ và tên phải từ 2 đến 100 ký tự'
  }

  const emailError = validateEmail(values.email)
  if (emailError) errors.email = emailError

  if (!values.password) {
    errors.password = 'Vui lòng nhập mật khẩu'
  } else if (!VISIBLE_ASCII_PASSWORD_REGEX.test(values.password)) {
    errors.password = 'Mật khẩu phải dài 8–64 ký tự ASCII không chứa khoảng trắng'
  } else if (!HAS_LETTER_REGEX.test(values.password) || !HAS_DIGIT_REGEX.test(values.password)) {
    errors.password = 'Mật khẩu phải có ít nhất một chữ cái và một chữ số'
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Vui lòng xác nhận mật khẩu'
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Mật khẩu xác nhận không khớp'
  }

  return errors
}

import { describe, expect, it } from 'vitest'
import {
  validateChangePassword,
  validateForgotPassword,
  validateLogin,
  validateProfile,
  validateRegister,
  validateResetPassword,
} from './authValidation'

describe('validateLogin', () => {
  it('chấp nhận thông tin hợp lệ', () => {
    expect(validateLogin({ email: 'truc@fintrack.local', password: 'Password1' })).toEqual({})
  })

  it('báo lỗi khi bỏ trống email và mật khẩu', () => {
    const errors = validateLogin({ email: '   ', password: '' })
    expect(errors.email).toBeDefined()
    expect(errors.password).toBeDefined()
  })

  it('báo lỗi khi email sai định dạng hoặc dài quá 150 ký tự', () => {
    expect(validateLogin({ email: 'khong-phai-email', password: 'Password1' }).email).toBeDefined()
    const tooLong = `${'a'.repeat(140)}@example.com`
    expect(tooLong.length).toBeGreaterThan(150)
    expect(validateLogin({ email: tooLong, password: 'Password1' }).email).toBeDefined()
  })
})

describe('validateRegister', () => {
  const valid = {
    fullName: 'Nguyễn Thanh Trúc',
    email: 'truc@fintrack.local',
    password: 'Password1',
    confirmPassword: 'Password1',
  }

  it('chấp nhận dữ liệu hợp lệ', () => {
    expect(validateRegister(valid)).toEqual({})
  })

  it('báo lỗi họ và tên quá ngắn hoặc quá dài', () => {
    expect(validateRegister({ ...valid, fullName: 'A' }).fullName).toBeDefined()
    expect(validateRegister({ ...valid, fullName: '  ' }).fullName).toBeDefined()
    expect(validateRegister({ ...valid, fullName: 'a'.repeat(101) }).fullName).toBeDefined()
  })

  it('báo lỗi email trống, sai định dạng hoặc quá 150 ký tự', () => {
    expect(validateRegister({ ...valid, email: '' }).email).toBeDefined()
    expect(validateRegister({ ...valid, email: 'abc@' }).email).toBeDefined()
    const tooLong = `${'a'.repeat(140)}@example.com`
    expect(validateRegister({ ...valid, email: tooLong }).email).toBeDefined()
  })

  it('kiểm tra đầy đủ quy tắc mật khẩu', () => {
    expect(validateRegister({ ...valid, password: '', confirmPassword: '' }).password).toBeDefined()
    expect(validateRegister({ ...valid, password: 'Ab1', confirmPassword: 'Ab1' }).password).toBeDefined()
    expect(validateRegister({ ...valid, password: 'OnlyLetters', confirmPassword: 'OnlyLetters' }).password).toBeDefined()
    expect(validateRegister({ ...valid, password: '123456789', confirmPassword: '123456789' }).password).toBeDefined()
    expect(validateRegister({ ...valid, password: 'Pass 1234', confirmPassword: 'Pass 1234' }).password).toBeDefined()
    expect(validateRegister({ ...valid, password: 'MậtKhẩu123', confirmPassword: 'MậtKhẩu123' }).password).toBeDefined()
    const tooLong = `A1${'a'.repeat(63)}`
    expect(validateRegister({ ...valid, password: tooLong, confirmPassword: tooLong }).password).toBeDefined()
  })

  it('báo lỗi khi xác nhận mật khẩu không khớp hoặc trống', () => {
    expect(validateRegister({ ...valid, confirmPassword: '' }).confirmPassword).toBeDefined()
    expect(validateRegister({ ...valid, confirmPassword: 'Password2' }).confirmPassword).toBeDefined()
  })
})

describe('validateForgotPassword', () => {
  it('chấp nhận email hợp lệ', () => {
    expect(validateForgotPassword({ email: 'truc@fintrack.local' })).toEqual({})
  })

  it('báo lỗi email trống, sai định dạng hoặc quá 150 ký tự', () => {
    expect(validateForgotPassword({ email: '  ' }).email).toBeDefined()
    expect(validateForgotPassword({ email: 'invalid-email' }).email).toBeDefined()
    expect(validateForgotPassword({ email: `${'a'.repeat(140)}@example.com` }).email).toBeDefined()
  })
})

describe('validateResetPassword', () => {
  it('chấp nhận mật khẩu mới hợp lệ và khớp xác nhận', () => {
    expect(validateResetPassword({ newPassword: 'NewPassword1', confirmPassword: 'NewPassword1' })).toEqual({})
  })

  it('báo lỗi mật khẩu mới sai quy tắc BR02 hoặc xác nhận không khớp', () => {
    expect(validateResetPassword({ newPassword: 'short1', confirmPassword: 'short1' }).newPassword).toBeDefined()
    expect(validateResetPassword({ newPassword: 'OnlyLetters', confirmPassword: 'OnlyLetters' }).newPassword).toBeDefined()
    expect(validateResetPassword({ newPassword: 'NewPassword1', confirmPassword: '' }).confirmPassword).toBeDefined()
    expect(validateResetPassword({ newPassword: 'NewPassword1', confirmPassword: 'OtherPassword1' }).confirmPassword).toBeDefined()
  })
})

describe('validateProfile', () => {
  it('chấp nhận họ tên và ngưỡng hợp lệ', () => {
    expect(validateProfile({ fullName: 'Nguyễn Thanh Trúc', alertThreshold: '80' })).toEqual({})
    expect(validateProfile({ fullName: 'An', alertThreshold: '1' })).toEqual({})
    expect(validateProfile({ fullName: 'Bình', alertThreshold: '99' })).toEqual({})
  })

  it('báo lỗi họ tên và ngưỡng cảnh báo ngoài phạm vi 1–99 hoặc không nguyên', () => {
    expect(validateProfile({ fullName: 'A', alertThreshold: '80' }).fullName).toBeDefined()
    expect(validateProfile({ fullName: 'a'.repeat(101), alertThreshold: '80' }).fullName).toBeDefined()
    expect(validateProfile({ fullName: 'Trúc', alertThreshold: '' }).alertThreshold).toBeDefined()
    expect(validateProfile({ fullName: 'Trúc', alertThreshold: '0' }).alertThreshold).toBeDefined()
    expect(validateProfile({ fullName: 'Trúc', alertThreshold: '100' }).alertThreshold).toBeDefined()
    expect(validateProfile({ fullName: 'Trúc', alertThreshold: '80.5' }).alertThreshold).toBeDefined()
    expect(validateProfile({ fullName: 'Trúc', alertThreshold: '-5' }).alertThreshold).toBeDefined()
    expect(validateProfile({ fullName: 'Trúc', alertThreshold: 'abc' }).alertThreshold).toBeDefined()
  })
})

describe('validateChangePassword', () => {
  it('chấp nhận dữ liệu đổi mật khẩu hợp lệ', () => {
    expect(
      validateChangePassword({
        currentPassword: 'OldPassword1',
        newPassword: 'NewPassword2',
        confirmPassword: 'NewPassword2',
      }),
    ).toEqual({})
  })

  it('báo lỗi thiếu mật khẩu hiện tại, mật khẩu mới sai quy tắc hoặc không khớp', () => {
    const errors = validateChangePassword({
      currentPassword: '',
      newPassword: '123',
      confirmPassword: '456',
    })
    expect(errors.currentPassword).toBeDefined()
    expect(errors.newPassword).toBeDefined()
    expect(errors.confirmPassword).toBeDefined()
  })
})

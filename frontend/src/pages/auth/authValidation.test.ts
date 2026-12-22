import { describe, expect, it } from 'vitest'
import { validateLogin, validateRegister } from './authValidation'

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

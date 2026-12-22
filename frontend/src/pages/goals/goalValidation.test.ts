import { expect, it } from 'vitest'
import { validateDeposit, validateGoal } from './goalValidation'

const today = '2026-11-15'

it('mục tiêu hợp lệ thì không có lỗi', () => {
  expect(validateGoal({ name: 'Mua xe', targetAmount: 1, deadline: '2026-11-16' }, today)).toEqual({})
})

it('báo lỗi từng ô của mục tiêu, hạn phải sau hôm nay', () => {
  expect(Object.keys(validateGoal({ name: '  ', targetAmount: 0, deadline: today }, today))).toEqual([
    'name',
    'targetAmount',
    'deadline',
  ])
  expect(validateGoal({ name: 'a'.repeat(101), targetAmount: 1_000_000_000_000, deadline: '' }, today)).toEqual({
    name: 'Tên mục tiêu tối đa 100 ký tự',
    targetAmount: 'Số tiền tối đa 999.999.999.999 đ',
    deadline: 'Chọn hạn hoàn thành',
  })
})

it('nạp tiền được hôm nay nhưng không được ở tương lai', () => {
  expect(validateDeposit({ amount: 1000, depositDate: today }, today)).toEqual({})
  expect(validateDeposit({ amount: 0, depositDate: '2026-11-16' }, today)).toEqual({
    amount: 'Số tiền phải lớn hơn 0',
    depositDate: 'Ngày nạp không được ở tương lai',
  })
})

import type { DepositInput, GoalInput } from '../../types/goal'

const MAX_AMOUNT = 999_999_999_999

type Errors = Record<string, string>

/** Kiểm tra trước khi gửi để báo lỗi ngay dưới ô nhập. Backend vẫn kiểm tra lại. */
export function validateGoal({ name, targetAmount, deadline }: GoalInput, today: string): Errors {
  const errors: Errors = {}
  if (!name.trim()) errors.name = 'Nhập tên mục tiêu'
  else if (name.trim().length > 100) errors.name = 'Tên mục tiêu tối đa 100 ký tự'
  const amountError = validateAmount(targetAmount)
  if (amountError) errors.targetAmount = amountError
  if (!deadline) errors.deadline = 'Chọn hạn hoàn thành'
  else if (deadline <= today) errors.deadline = 'Hạn hoàn thành phải sau hôm nay'
  return errors
}

export function validateDeposit({ amount, depositDate }: DepositInput, today: string): Errors {
  const errors: Errors = {}
  const amountError = validateAmount(amount)
  if (amountError) errors.amount = amountError
  if (!depositDate) errors.depositDate = 'Chọn ngày nạp'
  else if (depositDate > today) errors.depositDate = 'Ngày nạp không được ở tương lai'
  return errors
}

function validateAmount(amount: number) {
  if (!Number.isInteger(amount) || amount <= 0) return 'Số tiền phải lớn hơn 0'
  if (amount > MAX_AMOUNT) return 'Số tiền tối đa 999.999.999.999 đ'
  return null
}

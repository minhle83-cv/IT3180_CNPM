import { expect, it } from 'vitest'
import { parseBudgetLimit, parseBudgetYear } from './budgetValidation'

it('chấp nhận hạn mức nguyên VND đến mức tối đa của API', () => {
  expect(parseBudgetLimit('1')).toBe(1)
  expect(parseBudgetLimit(' 00050 ')).toBe(50)
  expect(parseBudgetLimit('999999999999')).toBe(999_999_999_999)
})

it('từ chối hạn mức trống, ngoài phạm vi hoặc sai định dạng', () => {
  for (const input of ['', ' ', '0', '-1', '1.5', '1e3', '0x10', '1.000', '1000000000000']) {
    expect(parseBudgetLimit(input), input).toBeNull()
  }
})

it('chấp nhận năm trong phạm vi API và từ chối các định dạng khác', () => {
  expect(parseBudgetYear('1')).toBe(1)
  expect(parseBudgetYear('9999')).toBe(9999)
  for (const input of ['', '0', '-1', '1.5', '1e3', '10000']) {
    expect(parseBudgetYear(input), input).toBeNull()
  }
})

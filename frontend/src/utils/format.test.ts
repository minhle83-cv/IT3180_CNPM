import { expect, it } from 'vitest'
import { formatDate, formatDateTime, formatMoney, todayIso } from './format'

it('định dạng tiền và ngày kiểu Việt Nam', () => {
  expect(formatMoney(1500000)).toBe('1.500.000 đ')
  expect(formatDate('2026-11-05')).toBe('05/11/2026')
})

it('đổi giờ UTC sang giờ Việt Nam, kể cả khi sang ngày mới', () => {
  expect(formatDateTime('2026-11-05T17:30:00Z')).toBe('00:30 06/11/2026')
  expect(todayIso(new Date('2026-11-05T17:30:00Z'))).toBe('2026-11-06')
})

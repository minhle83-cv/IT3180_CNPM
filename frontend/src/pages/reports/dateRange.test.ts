import { describe, expect, it } from 'vitest'
import {
  formatChangePercent,
  formatChartPeriod,
  formatCompactVnd,
  getCurrentMonthRange,
} from './dateRange'

describe('getCurrentMonthRange', () => {
  it('trả về ngày đầu tháng đến hôm nay cùng năm và tháng', () => {
    expect(getCurrentMonthRange('2026-12-22')).toEqual({
      from: '2026-12-01',
      to: '2026-12-22',
      year: 2026,
      month: 12,
    })
  })
})

describe('formatChartPeriod', () => {
  it('định dạng ngày và tháng ngắn gọn cho trục biểu đồ', () => {
    expect(formatChartPeriod('2026-12-05')).toBe('05/12')
    expect(formatChartPeriod('2026-12')).toBe('12/2026')
    expect(formatChartPeriod('khac')).toBe('khac')
  })
})

describe('formatCompactVnd', () => {
  it('rút gọn số tiền VND theo quy ước tiếng Việt', () => {
    expect(formatCompactVnd(0)).toBe('0')
    expect(formatCompactVnd(500_000)).toBe('500k')
    expect(formatCompactVnd(1_500_000)).toBe('1,5 tr')
    expect(formatCompactVnd(2_000_000_000)).toBe('2 tỷ')
    expect(formatCompactVnd(-1_200_000)).toBe('-1,2 tr')
  })
})

describe('formatChangePercent', () => {
  it('hiển thị gạch ngang khi kỳ trước bằng 0 và có dấu khi khác 0', () => {
    expect(formatChangePercent(null)).toBe('—')
    expect(formatChangePercent(12.5)).toBe('+12,5%')
    expect(formatChangePercent(-8)).toBe('-8,0%')
    expect(formatChangePercent(0)).toBe('0,0%')
  })
})

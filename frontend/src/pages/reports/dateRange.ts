import { todayIso } from '../../utils/format'

export type CurrentMonthRange = {
  from: string
  to: string
  year: number
  month: number
}

export type DateRangePreset =
  | 'THIS_MONTH'
  | 'LAST_MONTH'
  | 'LAST_30_DAYS'
  | 'THIS_QUARTER'
  | 'THIS_YEAR'

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/
const MS_PER_DAY = 86_400_000
const MAX_RANGE_DAYS = 366

const pad2 = (value: number) => String(value).padStart(2, '0')

function formatUtcDate(date: Date): string {
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`
}

function parseIsoParts(iso: string): { year: number; month: number; day: number } | null {
  if (!ISO_DATE_REGEX.test(iso)) return null
  const [y, m, d] = iso.split('-').map(Number)
  const check = new Date(Date.UTC(y, m - 1, d))
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== m - 1 ||
    check.getUTCDate() !== d
  ) {
    return null
  }
  return { year: y, month: m, day: d }
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

export function getCurrentMonthRange(today = todayIso()): CurrentMonthRange {
  const [yearStr, monthStr] = today.split('-')
  const year = Number(yearStr)
  const month = Number(monthStr)
  return {
    from: `${yearStr}-${pad2(month)}-01`,
    to: today,
    year,
    month,
  }
}

export function getPresetRange(
  preset: DateRangePreset,
  today = todayIso(),
): { from: string; to: string } {
  const parts = parseIsoParts(today)
  if (!parts) return { from: today, to: today }
  const { year, month, day } = parts

  switch (preset) {
    case 'THIS_MONTH':
      return { from: `${year}-${pad2(month)}-01`, to: today }
    case 'LAST_MONTH': {
      const prevYear = month === 1 ? year - 1 : year
      const prevMonth = month === 1 ? 12 : month - 1
      const lastDay = daysInMonth(prevYear, prevMonth)
      return {
        from: `${prevYear}-${pad2(prevMonth)}-01`,
        to: `${prevYear}-${pad2(prevMonth)}-${pad2(lastDay)}`,
      }
    }
    case 'LAST_30_DAYS': {
      const end = new Date(Date.UTC(year, month - 1, day))
      const start = new Date(end.getTime() - 29 * MS_PER_DAY)
      return { from: formatUtcDate(start), to: today }
    }
    case 'THIS_QUARTER': {
      const quarterStartMonth = Math.floor((month - 1) / 3) * 3 + 1
      return { from: `${year}-${pad2(quarterStartMonth)}-01`, to: today }
    }
    case 'THIS_YEAR':
      return { from: `${year}-01-01`, to: today }
  }
}

/** Kiểm tra khoảng ngày hợp lệ: bắt buộc, from <= to, tối đa 366 ngày (gồm cả hai đầu). */
export function validateDateRange(from: string, to: string): string | null {
  if (!from || !to) return 'Vui lòng chọn đầy đủ ngày bắt đầu và ngày kết thúc'
  const start = parseIsoParts(from)
  const end = parseIsoParts(to)
  if (!start || !end) return 'Định dạng ngày không hợp lệ'

  const startMs = Date.UTC(start.year, start.month - 1, start.day)
  const endMs = Date.UTC(end.year, end.month - 1, end.day)
  if (startMs > endMs) return 'Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc'

  const inclusiveDays = Math.floor((endMs - startMs) / MS_PER_DAY) + 1
  if (inclusiveDays > MAX_RANGE_DAYS) {
    return 'Khoảng thời gian tối đa là 366 ngày'
  }
  return null
}

/** '2026-12-05' -> '05/12', '2026-12' -> '12/2026' */
export function formatChartPeriod(period: string): string {
  const parts = period.split('-')
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}`
  }
  if (parts.length === 2) {
    return `${parts[1]}/${parts[0]}`
  }
  return period
}

const oneDecimalVi = new Intl.NumberFormat('vi-VN', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

const compactNumberVi = new Intl.NumberFormat('vi-VN', {
  maximumFractionDigits: 1,
})

/** 1500000 -> '1,5 tr', 500000 -> '500k', 0 -> '0' */
export function formatCompactVnd(value: number): string {
  const abs = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  if (abs >= 1_000_000_000) {
    return `${sign}${compactNumberVi.format(abs / 1_000_000_000)} tỷ`
  }
  if (abs >= 1_000_000) {
    return `${sign}${compactNumberVi.format(abs / 1_000_000)} tr`
  }
  if (abs >= 1_000) {
    return `${sign}${compactNumberVi.format(abs / 1_000)}k`
  }
  return `${sign}${abs}`
}

/** null -> '—', 12.5 -> '+12,5%', -8 -> '-8,0%', 0 -> '0,0%' */
export function formatChangePercent(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—'
  if (value > 0) return `+${oneDecimalVi.format(value)}%`
  if (value < 0) return `${oneDecimalVi.format(value)}%`
  return `${oneDecimalVi.format(0)}%`
}

import { todayIso } from '../../utils/format'

export type CurrentMonthRange = {
  from: string
  to: string
  year: number
  month: number
}

const pad2 = (value: number) => String(value).padStart(2, '0')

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

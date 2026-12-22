import { type FormEvent, useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { adminApi } from '../../api/adminApi'
import IncomeExpenseTrendChart from '../../components/charts/IncomeExpenseTrendChart'
import { inputClass } from '../../components/form/FormField'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import ErrorState from '../../components/ui/ErrorState'
import PageHeader from '../../components/ui/PageHeader'
import Spinner from '../../components/ui/Spinner'
import type { AdminReportParams, AdminReportPoint } from '../../types/admin'
import type { GroupBy } from '../../types/common'
import type { TrendPoint } from '../../types/report'
import { getApiError } from '../../utils/apiError'
import { formatMoney } from '../../utils/format'
import {
  type DateRangePreset,
  formatChartPeriod,
  getPresetRange,
  validateDateRange,
} from '../reports/dateRange'

const PRESETS: { id: DateRangePreset; label: string }[] = [
  { id: 'THIS_MONTH', label: 'Tháng này' },
  { id: 'LAST_MONTH', label: 'Tháng trước' },
  { id: 'LAST_30_DAYS', label: '30 ngày qua' },
  { id: 'THIS_QUARTER', label: 'Quý này' },
  { id: 'THIS_YEAR', label: 'Năm nay' },
]

const numberFormat = new Intl.NumberFormat('vi-VN')

export default function AdminReportsPage() {
  const [initialRange] = useState(() => getPresetRange('THIS_MONTH'))
  const [activePreset, setActivePreset] = useState<DateRangePreset | null>('THIS_MONTH')
  const [fromInput, setFromInput] = useState(initialRange.from)
  const [toInput, setToInput] = useState(initialRange.to)
  const [groupByInput, setGroupByInput] = useState<GroupBy>('DAY')
  const [rangeError, setRangeError] = useState<string | null>(null)

  const [applied, setApplied] = useState<AdminReportParams>({
    from: initialRange.from,
    to: initialRange.to,
    groupBy: 'DAY',
  })

  const [rows, setRows] = useState<AdminReportPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    adminApi
      .getReports(applied)
      .then((res) => {
        if (cancelled) return
        setRows(res)
        setLoadError(null)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setLoadError(getApiError(error).message)
      })
      .finally(() => {
        if (cancelled) return
        setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [applied, reloadKey])

  function applyFilter(next: AdminReportParams) {
    setLoading(true)
    setLoadError(null)
    setApplied(next)
  }

  function handlePresetClick(preset: DateRangePreset) {
    const nextRange = getPresetRange(preset)
    const nextGroupBy: GroupBy = preset === 'THIS_YEAR' ? 'MONTH' : 'DAY'
    setActivePreset(preset)
    setFromInput(nextRange.from)
    setToInput(nextRange.to)
    setGroupByInput(nextGroupBy)
    setRangeError(null)
    applyFilter({ from: nextRange.from, to: nextRange.to, groupBy: nextGroupBy })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const error = validateDateRange(fromInput, toInput)
    if (error) {
      setRangeError(error)
      return
    }
    setRangeError(null)
    setActivePreset(null)
    applyFilter({ from: fromInput, to: toInput, groupBy: groupByInput })
  }

  function handleRetry() {
    setLoading(true)
    setLoadError(null)
    setReloadKey((prev) => prev + 1)
  }

  async function handleExportCsv() {
    setExporting(true)
    try {
      const blob = await adminApi.exportReportsCsv(applied)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `bao-cao-he-thong-${applied.from}_${applied.to}.csv`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      toast.success('Đã tải báo cáo CSV')
    } catch (error) {
      toast.error(getApiError(error).message)
    } finally {
      setExporting(false)
    }
  }

  const totals = rows.reduce(
    (acc, row) => ({
      newUsers: acc.newUsers + row.newUsers,
      transactionCount: acc.transactionCount + row.transactionCount,
      totalIncome: acc.totalIncome + row.totalIncome,
      totalExpense: acc.totalExpense + row.totalExpense,
    }),
    { newUsers: 0, transactionCount: 0, totalIncome: 0, totalExpense: 0 },
  )

  const trendData: TrendPoint[] = rows.map((row) => ({
    period: row.period,
    income: row.totalIncome,
    expense: row.totalExpense,
  }))

  return (
    <section className="space-y-6">
      <PageHeader
        title="Báo cáo hệ thống" description="Số liệu cộng gộp toàn hệ thống."
        actions={
          <Button variant="secondary" loading={exporting} onClick={handleExportCsv}>
            <Download size={16} aria-hidden />
            {exporting ? 'Đang xuất...' : 'Tải CSV'}
          </Button>
        }
      />

      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handlePresetClick(preset.id)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                activePreset === preset.id
                  ? 'bg-brand text-white'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
          <div className="space-y-1">
            <label htmlFor="adminReportFrom" className="text-sm font-medium text-slate-700">
              Từ ngày
            </label>
            <input
              id="adminReportFrom"
              type="date"
              value={fromInput}
              onChange={(e) => {
                setFromInput(e.target.value)
                setRangeError(null)
              }}
              className={inputClass}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="adminReportTo" className="text-sm font-medium text-slate-700">
              Đến ngày
            </label>
            <input
              id="adminReportTo"
              type="date"
              value={toInput}
              onChange={(e) => {
                setToInput(e.target.value)
                setRangeError(null)
              }}
              className={inputClass}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="adminReportGroupBy" className="text-sm font-medium text-slate-700">
              Nhóm theo
            </label>
            <select
              id="adminReportGroupBy"
              value={groupByInput}
              onChange={(e) => setGroupByInput(e.target.value === 'MONTH' ? 'MONTH' : 'DAY')}
              className={inputClass}
            >
              <option value="DAY">Theo ngày</option>
              <option value="MONTH">Theo tháng</option>
            </select>
          </div>

          <Button type="submit" className="w-full">
            Xem báo cáo
          </Button>
        </form>

        {rangeError && (
          <p role="alert" className="text-sm text-expense">
            {rangeError}
          </p>
        )}
      </div>

      {loading ? (
        <Spinner />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={handleRetry} />
      ) : rows.length === 0 ? (
        <EmptyState message="Không có dữ liệu báo cáo trong khoảng thời gian đã chọn" />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">Người dùng mới</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
                {numberFormat.format(totals.newUsers)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">Số giao dịch</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
                {numberFormat.format(totals.transactionCount)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">Tổng thu toàn hệ thống</p>
              <p className="mt-1 text-2xl font-semibold text-income tabular-nums">
                {formatMoney(totals.totalIncome)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">Tổng chi toàn hệ thống</p>
              <p className="mt-1 text-2xl font-semibold text-expense tabular-nums">
                {formatMoney(totals.totalExpense)}
              </p>
            </div>
          </div>

          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">Biểu đồ thu chi hệ thống</h2>
              <span className="text-xs text-slate-500">
                {applied.groupBy === 'MONTH' ? 'Theo tháng' : 'Theo ngày'}
              </span>
            </div>
            <IncomeExpenseTrendChart
              data={trendData}
              emptyMessage="Chưa có giao dịch hệ thống trong kỳ này"
            />
          </div>

          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Kỳ</th>
                  <th className="px-4 py-3 text-right font-medium">Người dùng mới</th>
                  <th className="px-4 py-3 text-right font-medium">Số giao dịch</th>
                  <th className="px-4 py-3 text-right font-medium">Tổng thu</th>
                  <th className="px-4 py-3 text-right font-medium">Tổng chi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {rows.map((row) => (
                  <tr key={row.period} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {formatChartPeriod(row.period)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">
                      {numberFormat.format(row.newUsers)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">
                      {numberFormat.format(row.transactionCount)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-income">
                      {formatMoney(row.totalIncome)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-expense">
                      {formatMoney(row.totalExpense)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="space-y-3 md:hidden">
            {rows.map((row) => (
              <li
                key={row.period}
                className="space-y-2 rounded-xl border border-slate-200 bg-white p-4 text-sm shadow-sm tabular-nums"
              >
                <p className="font-semibold text-slate-900">{formatChartPeriod(row.period)}</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-500">Người dùng mới</span>
                    <p className="font-medium text-slate-900">{numberFormat.format(row.newUsers)}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Số giao dịch</span>
                    <p className="font-medium text-slate-900">
                      {numberFormat.format(row.transactionCount)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Tổng thu</span>
                    <p className="font-medium text-income">{formatMoney(row.totalIncome)}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Tổng chi</span>
                    <p className="font-medium text-expense">{formatMoney(row.totalExpense)}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

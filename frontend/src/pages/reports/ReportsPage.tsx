import { type FormEvent, useEffect, useState } from 'react'
import { AlertTriangle, Lightbulb, TrendingUp } from 'lucide-react'
import { reportApi } from '../../api/reportApi'
import CategoryPieChart from '../../components/charts/CategoryPieChart'
import IncomeExpenseTrendChart from '../../components/charts/IncomeExpenseTrendChart'
import { inputClass } from '../../components/form/FormField'
import Button from '../../components/ui/Button'
import CategoryIcon from '../../components/ui/CategoryIcon'
import EmptyState from '../../components/ui/EmptyState'
import ErrorState from '../../components/ui/ErrorState'
import PageHeader from '../../components/ui/PageHeader'
import Spinner from '../../components/ui/Spinner'
import type { GroupBy, TxnType } from '../../types/common'
import type {
  CategoryBreakdownItem,
  InsightComment,
  InsightCommentCode,
  ReportSummary,
  SpendingForecast,
  TrendPoint,
} from '../../types/report'
import { getApiError } from '../../utils/apiError'
import { formatDate, formatMoney } from '../../utils/format'
import {
  type DateRangePreset,
  formatChangePercent,
  getPresetRange,
  validateDateRange,
} from './dateRange'

const PRESETS: { id: DateRangePreset; label: string }[] = [
  { id: 'THIS_MONTH', label: 'Tháng này' },
  { id: 'LAST_MONTH', label: 'Tháng trước' },
  { id: 'LAST_30_DAYS', label: '30 ngày qua' },
  { id: 'THIS_QUARTER', label: 'Quý này' },
  { id: 'THIS_YEAR', label: 'Năm nay' },
]

const COMMENT_STYLE: Record<InsightCommentCode, { border: string; title: string }> = {
  EXPENSE_OVER_INCOME: {
    border: 'border-red-200 bg-red-50 text-red-900',
    title: 'Chi vượt thu',
  },
  EXPENSE_INCREASED: {
    border: 'border-amber-200 bg-amber-50 text-amber-900',
    title: 'Chi tiêu tăng mạnh',
  },
  CATEGORY_DOMINANT: {
    border: 'border-sky-200 bg-sky-50 text-sky-900',
    title: 'Danh mục chiếm tỷ trọng cao',
  },
}

type AppliedFilter = {
  from: string
  to: string
  groupBy: GroupBy
  categoryType: TxnType
}

type CoreReportData = {
  summary: ReportSummary
  byCategory: CategoryBreakdownItem[]
  trend: TrendPoint[]
}

export default function ReportsPage() {
  const [initialRange] = useState(() => getPresetRange('THIS_MONTH'))
  const [activePreset, setActivePreset] = useState<DateRangePreset | null>('THIS_MONTH')
  const [fromInput, setFromInput] = useState(initialRange.from)
  const [toInput, setToInput] = useState(initialRange.to)
  const [groupByInput, setGroupByInput] = useState<GroupBy>('DAY')
  const [rangeError, setRangeError] = useState<string | null>(null)

  const [applied, setApplied] = useState<AppliedFilter>({
    from: initialRange.from,
    to: initialRange.to,
    groupBy: 'DAY',
    categoryType: 'EXPENSE',
  })

  const [coreData, setCoreData] = useState<CoreReportData | null>(null)
  const [coreLoading, setCoreLoading] = useState(true)
  const [coreError, setCoreError] = useState<string | null>(null)

  const [forecast, setForecast] = useState<SpendingForecast | null>(null)
  const [forecastError, setForecastError] = useState<string | null>(null)
  const [comments, setComments] = useState<InsightComment[] | null>(null)
  const [commentsError, setCommentsError] = useState<string | null>(null)

  const [reloadKey, setReloadKey] = useState(0)

  // Tải phần báo cáo chính song song (summary, by-category, trend).
  useEffect(() => {
    let cancelled = false
    const dateParams = { from: applied.from, to: applied.to }

    Promise.all([
      reportApi.summary(dateParams),
      reportApi.byCategory({ ...dateParams, type: applied.categoryType }),
      reportApi.trend({ ...dateParams, groupBy: applied.groupBy }),
    ])
      .then(([summary, byCategory, trend]) => {
        if (cancelled) return
        setCoreData({ summary, byCategory, trend })
        setCoreError(null)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setCoreError(getApiError(error).message)
      })
      .finally(() => {
        if (cancelled) return
        setCoreLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [applied, reloadKey])

  // Tải phần thông minh độc lập: lỗi API insight không làm mất số liệu báo cáo chính.
  useEffect(() => {
    let cancelled = false
    const dateParams = { from: applied.from, to: applied.to }

    Promise.allSettled([reportApi.forecast(), reportApi.comments(dateParams)]).then(
      ([forecastRes, commentsRes]) => {
        if (cancelled) return

        if (forecastRes.status === 'fulfilled') {
          setForecast(forecastRes.value)
          setForecastError(null)
        } else {
          setForecast(null)
          setForecastError('Không thể tải dự báo chi tiêu lúc này.')
        }

        if (commentsRes.status === 'fulfilled') {
          setComments(commentsRes.value)
          setCommentsError(null)
        } else {
          setComments(null)
          setCommentsError('Không thể tải nhận xét tự động lúc này.')
        }
      },
    )

    return () => {
      cancelled = true
    }
  }, [applied.from, applied.to, reloadKey])

  function applyFilter(next: AppliedFilter) {
    setCoreLoading(true)
    setCoreError(null)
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
    applyFilter({
      from: nextRange.from,
      to: nextRange.to,
      groupBy: nextGroupBy,
      categoryType: applied.categoryType,
    })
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
    applyFilter({
      from: fromInput,
      to: toInput,
      groupBy: groupByInput,
      categoryType: applied.categoryType,
    })
  }

  function handleCategoryTypeChange(type: TxnType) {
    if (type === applied.categoryType) return
    applyFilter({ ...applied, categoryType: type })
  }

  function handleRetry() {
    setCoreLoading(true)
    setCoreError(null)
    setReloadKey((prev) => prev + 1)
  }

  return (
    <section className="space-y-6">
      <PageHeader title="Báo cáo cá nhân" />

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
            <label htmlFor="reportFrom" className="text-sm font-medium text-slate-700">
              Từ ngày
            </label>
            <input
              id="reportFrom"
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
            <label htmlFor="reportTo" className="text-sm font-medium text-slate-700">
              Đến ngày
            </label>
            <input
              id="reportTo"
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
            <label htmlFor="reportGroupBy" className="text-sm font-medium text-slate-700">
              Nhóm theo
            </label>
            <select
              id="reportGroupBy"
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

      {coreLoading ? (
        <Spinner />
      ) : coreError || !coreData ? (
        <ErrorState message={coreError ?? 'Không thể tải báo cáo'} onRetry={handleRetry} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">Tổng thu nhập</p>
              <p className="mt-1 text-2xl font-semibold text-income tabular-nums">
                {formatMoney(coreData.summary.income)}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                Kỳ trước: {formatMoney(coreData.summary.previous.income)} ·{' '}
                <span className="font-medium text-slate-700">
                  {formatChangePercent(coreData.summary.incomeChangePercent)}
                </span>
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">Tổng chi tiêu</p>
              <p className="mt-1 text-2xl font-semibold text-expense tabular-nums">
                {formatMoney(coreData.summary.expense)}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                Kỳ trước: {formatMoney(coreData.summary.previous.expense)} ·{' '}
                <span className="font-medium text-slate-700">
                  {formatChangePercent(coreData.summary.expenseChangePercent)}
                </span>
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">Số dư</p>
              <p
                className={`mt-1 text-2xl font-semibold tabular-nums ${
                  coreData.summary.balance < 0 ? 'text-expense' : 'text-slate-900'
                }`}
              >
                {formatMoney(coreData.summary.balance)}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                Kỳ trước: {formatMoney(coreData.summary.previous.balance)} ·{' '}
                {formatDate(applied.from)} – {formatDate(applied.to)}
              </p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <TrendingUp size={18} className="text-brand" aria-hidden />
                <h2 className="text-base font-semibold text-slate-900">Dự báo chi tiêu tháng này</h2>
              </div>
              {forecastError ? (
                <p className="text-sm text-slate-500">{forecastError}</p>
              ) : !forecast ? (
                <p className="text-sm text-slate-500">Đang tải dự báo...</p>
              ) : (
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600">Đã chi ({forecast.daysPassed}/{forecast.daysInMonth} ngày)</span>
                    <span className="font-medium text-slate-900 tabular-nums">
                      {formatMoney(forecast.spent)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 p-3">
                    <span className="font-medium text-slate-700">Ước tính cuối tháng</span>
                    <span className="text-lg font-semibold text-expense tabular-nums">
                      {formatMoney(forecast.forecast)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <Lightbulb size={18} className="text-brand" aria-hidden />
                <h2 className="text-base font-semibold text-slate-900">Nhận xét tự động</h2>
              </div>
              {commentsError ? (
                <p className="text-sm text-slate-500">{commentsError}</p>
              ) : !comments ? (
                <p className="text-sm text-slate-500">Đang tải nhận xét...</p>
              ) : comments.length === 0 ? (
                <p className="text-sm text-slate-600">
                  Chi tiêu của bạn đang ổn định, chưa có cảnh báo đáng chú ý trong kỳ này.
                </p>
              ) : (
                <ul className="space-y-2">
                  {comments.map((comment) => {
                    const style = COMMENT_STYLE[comment.code]
                    return (
                      <li
                        key={`${comment.code}-${comment.message}`}
                        className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${style.border}`}
                      >
                        <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden />
                        <div>
                          <p className="font-medium">{style.title}</p>
                          <p>{comment.message}</p>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </div>

          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">Xu hướng thu chi</h2>
              <span className="text-xs text-slate-500">
                {applied.groupBy === 'MONTH' ? 'Theo tháng' : 'Theo ngày'}
              </span>
            </div>
            <IncomeExpenseTrendChart data={coreData.trend} />
          </div>

          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900">Phân bổ theo danh mục</h2>
              <div className="flex gap-2" role="group" aria-label="Loại giao dịch">
                <button
                  type="button"
                  onClick={() => handleCategoryTypeChange('EXPENSE')}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                    applied.categoryType === 'EXPENSE'
                      ? 'bg-brand text-white'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Chi tiêu
                </button>
                <button
                  type="button"
                  onClick={() => handleCategoryTypeChange('INCOME')}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                    applied.categoryType === 'INCOME'
                      ? 'bg-brand text-white'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Thu nhập
                </button>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <CategoryPieChart
                data={coreData.byCategory}
                emptyMessage={
                  applied.categoryType === 'EXPENSE'
                    ? 'Chưa có khoản chi nào trong kỳ này'
                    : 'Chưa có khoản thu nào trong kỳ này'
                }
              />

              {coreData.byCategory.length === 0 ? (
                <EmptyState message="Không có danh mục để thống kê" />
              ) : (
                <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {coreData.byCategory.map((item) => (
                    <li key={item.category.id} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                          <CategoryIcon name={item.category.icon} size={16} />
                        </span>
                        <span className="truncate text-sm font-medium text-slate-900">
                          {item.category.name}
                        </span>
                      </div>
                      <div className="shrink-0 text-right tabular-nums">
                        <p className="text-sm font-semibold text-slate-900">
                          {formatMoney(item.amount)}
                        </p>
                        <p className="text-xs text-slate-500">
                          {item.percent.toFixed(1).replace('.', ',')}%
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  )
}

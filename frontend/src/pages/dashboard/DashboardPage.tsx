import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { budgetApi } from '../../api/budgetApi'
import { goalApi } from '../../api/goalApi'
import { reportApi } from '../../api/reportApi'
import { transactionApi } from '../../api/transactionApi'
import CategoryPieChart from '../../components/charts/CategoryPieChart'
import IncomeExpenseTrendChart from '../../components/charts/IncomeExpenseTrendChart'
import CategoryIcon from '../../components/ui/CategoryIcon'
import EmptyState from '../../components/ui/EmptyState'
import ErrorState from '../../components/ui/ErrorState'
import PageHeader from '../../components/ui/PageHeader'
import Spinner from '../../components/ui/Spinner'
import type { AlertLevel, Budget, Goal, GoalStatus, Transaction } from '../../types/common'
import type { CategoryBreakdownItem, ReportSummary, TrendPoint } from '../../types/report'
import { getApiError } from '../../utils/apiError'
import { formatDate, formatMoney } from '../../utils/format'
import { formatChangePercent, getCurrentMonthRange } from '../reports/dateRange'

const ALERT_META: Record<AlertLevel, { label: string; bar: string; badge: string }> = {
  NORMAL: {
    label: 'Bình thường',
    bar: 'bg-brand',
    badge: 'bg-emerald-50 text-emerald-700',
  },
  NEAR: {
    label: 'Gần vượt',
    bar: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-800',
  },
  OVER: {
    label: 'Vượt hạn mức',
    bar: 'bg-expense',
    badge: 'bg-red-50 text-expense',
  },
}

const GOAL_STATUS_META: Record<GoalStatus, { label: string; badge: string }> = {
  IN_PROGRESS: { label: 'Đang thực hiện', badge: 'bg-sky-50 text-sky-700' },
  COMPLETED: { label: 'Hoàn thành', badge: 'bg-emerald-50 text-emerald-700' },
  OVERDUE: { label: 'Quá hạn', badge: 'bg-red-50 text-expense' },
}

type DashboardData = {
  summary: ReportSummary | null
  byCategory: CategoryBreakdownItem[] | null
  trend: TrendPoint[] | null
  budgets: Budget[] | null
  goals: Goal[] | null
  transactions: Transaction[] | null
  failedSections: string[]
  allFailedMessage: string | null
}

function SectionLink({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline">
      {label}
      <ArrowRight size={14} aria-hidden />
    </Link>
  )
}

export default function DashboardPage() {
  const [range] = useState(() => getCurrentMonthRange())
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    const dateParams = { from: range.from, to: range.to }

    Promise.allSettled([
      reportApi.summary(dateParams),
      reportApi.byCategory({ ...dateParams, type: 'EXPENSE' }),
      reportApi.trend({ ...dateParams, groupBy: 'DAY' }),
      budgetApi.list(range.month, range.year),
      goalApi.list(),
      transactionApi.list({ page: 0, size: 5 }),
    ]).then(([summaryRes, byCatRes, trendRes, budgetsRes, goalsRes, txnsRes]) => {
      if (cancelled) return

      const failedSections: string[] = []
      const results = [summaryRes, byCatRes, trendRes, budgetsRes, goalsRes, txnsRes]
      const labels = [
        'tổng hợp thu chi',
        'cơ cấu chi tiêu',
        'xu hướng thu chi',
        'ngân sách',
        'mục tiêu tiết kiệm',
        'giao dịch gần đây',
      ]

      results.forEach((res, idx) => {
        if (res.status === 'rejected') failedSections.push(labels[idx])
      })

      const allFailed = results.every((res) => res.status === 'rejected')
      const firstError = summaryRes.status === 'rejected' ? getApiError(summaryRes.reason).message : null

      setData({
        summary: summaryRes.status === 'fulfilled' ? summaryRes.value : null,
        byCategory: byCatRes.status === 'fulfilled' ? byCatRes.value : null,
        trend: trendRes.status === 'fulfilled' ? trendRes.value : null,
        budgets: budgetsRes.status === 'fulfilled' ? budgetsRes.value : null,
        goals: goalsRes.status === 'fulfilled' ? goalsRes.value : null,
        transactions: txnsRes.status === 'fulfilled' ? txnsRes.value.items : null,
        failedSections,
        allFailedMessage: allFailed
          ? (firstError ?? 'Không thể tải dữ liệu tổng quan')
          : null,
      })
      setLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [range, reloadKey])

  function handleRetry() {
    setLoading(true)
    setReloadKey((prev) => prev + 1)
  }

  if (loading) return <Spinner />

  if (!data || data.allFailedMessage) {
    return (
      <section>
        <PageHeader title="Tổng quan" />
        <ErrorState
          message={data?.allFailedMessage ?? 'Không thể tải dữ liệu tổng quan'}
          onRetry={handleRetry}
        />
      </section>
    )
  }

  const visibleBudgets = data.budgets?.slice(0, 5) ?? []
  const visibleGoals = data.goals?.slice(0, 4) ?? []
  const recentTxns = data.transactions ?? []

  return (
    <section className="space-y-6">
      <PageHeader
        title={`Tổng quan tháng ${range.month}/${range.year}`}
        actions={<SectionLink to="/reports" label="Xem báo cáo chi tiết" />}
      />

      {data.failedSections.length > 0 && (
        <div
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800"
        >
          Chưa tải được: {data.failedSections.join(', ')}. Các phần còn lại vẫn hiển thị bình thường.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Tổng thu nhập</p>
          <p className="mt-1 text-2xl font-semibold text-income tabular-nums">
            {data.summary ? formatMoney(data.summary.income) : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            So với kỳ trước:{' '}
            <span className="font-medium text-slate-700">
              {data.summary ? formatChangePercent(data.summary.incomeChangePercent) : '—'}
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Tổng chi tiêu</p>
          <p className="mt-1 text-2xl font-semibold text-expense tabular-nums">
            {data.summary ? formatMoney(data.summary.expense) : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            So với kỳ trước:{' '}
            <span className="font-medium text-slate-700">
              {data.summary ? formatChangePercent(data.summary.expenseChangePercent) : '—'}
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Số dư trong tháng</p>
          <p
            className={`mt-1 text-2xl font-semibold tabular-nums ${
              data.summary && data.summary.balance < 0 ? 'text-expense' : 'text-slate-900'
            }`}
          >
            {data.summary ? formatMoney(data.summary.balance) : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Từ {formatDate(range.from)} đến {formatDate(range.to)}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">Xu hướng thu chi</h2>
            <span className="text-xs text-slate-500">Theo ngày</span>
          </div>
          {data.trend ? (
            <IncomeExpenseTrendChart data={data.trend} />
          ) : (
            <EmptyState message="Không thể tải biểu đồ xu hướng thu chi" />
          )}
        </div>

        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">Cơ cấu chi tiêu</h2>
            <span className="text-xs text-slate-500">Theo danh mục</span>
          </div>
          {data.byCategory ? (
            <CategoryPieChart
              data={data.byCategory}
              emptyMessage="Chưa có khoản chi nào trong tháng này"
            />
          ) : (
            <EmptyState message="Không thể tải biểu đồ cơ cấu chi tiêu" />
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">Ngân sách tháng này</h2>
            <SectionLink to="/budgets" label="Xem tất cả" />
          </div>

          {!data.budgets ? (
            <EmptyState message="Không thể tải danh sách ngân sách" />
          ) : visibleBudgets.length === 0 ? (
            <EmptyState message="Bạn chưa đặt ngân sách cho tháng này" />
          ) : (
            <ul className="space-y-4">
              {visibleBudgets.map((budget) => {
                const meta = ALERT_META[budget.level]
                const clampedPercent = Math.min(Math.max(budget.percent, 0), 100)
                return (
                  <li key={budget.id} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="font-medium text-slate-900">
                        {budget.category ? budget.category.name : 'Ngân sách tổng'}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${meta.badge}`}>
                        {meta.label}
                      </span>
                    </div>
                    <div
                      className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
                      role="progressbar"
                      aria-valuenow={budget.percent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={budget.category ? budget.category.name : 'Ngân sách tổng'}
                    >
                      <div
                        className={`h-full rounded-full ${meta.bar}`}
                        style={{ width: `${clampedPercent}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
                      <span>
                        Đã chi {formatMoney(budget.spent)} / {formatMoney(budget.limitAmount)}
                      </span>
                      <span>{budget.percent}%</span>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">Mục tiêu tiết kiệm</h2>
            <SectionLink to="/goals" label="Xem tất cả" />
          </div>

          {!data.goals ? (
            <EmptyState message="Không thể tải mục tiêu tiết kiệm" />
          ) : visibleGoals.length === 0 ? (
            <EmptyState message="Bạn chưa có mục tiêu tiết kiệm nào" />
          ) : (
            <ul className="space-y-4">
              {visibleGoals.map((goal) => {
                const statusMeta = GOAL_STATUS_META[goal.status]
                const clampedPercent = Math.min(Math.max(goal.percent, 0), 100)
                return (
                  <li key={goal.id} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="truncate font-medium text-slate-900">{goal.name}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusMeta.badge}`}>
                        {statusMeta.label}
                      </span>
                    </div>
                    <div
                      className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
                      role="progressbar"
                      aria-valuenow={goal.percent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={goal.name}
                    >
                      <div
                        className="h-full rounded-full bg-brand"
                        style={{ width: `${clampedPercent}%` }}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
                      <span>
                        {formatMoney(goal.currentAmount)} / {formatMoney(goal.targetAmount)} ({goal.percent}%)
                      </span>
                      <span>Hạn: {formatDate(goal.deadline)}</span>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>

      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">Giao dịch gần đây</h2>
          <SectionLink to="/transactions" label="Xem tất cả" />
        </div>

        {!data.transactions ? (
          <EmptyState message="Không thể tải danh sách giao dịch" />
        ) : recentTxns.length === 0 ? (
          <EmptyState message="Chưa có giao dịch nào" />
        ) : (
          <ul className="divide-y divide-slate-100">
            {recentTxns.map((txn) => (
              <li key={txn.id} className="flex items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                    <CategoryIcon name={txn.category.icon} size={18} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{txn.category.name}</p>
                    <p className="truncate text-xs text-slate-500">
                      {txn.note ? `${txn.note} · ` : ''}
                      {formatDate(txn.txnDate)}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 text-sm font-semibold tabular-nums ${
                    txn.type === 'INCOME' ? 'text-income' : 'text-expense'
                  }`}
                >
                  {txn.type === 'INCOME' ? '+' : '-'}
                  {formatMoney(txn.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

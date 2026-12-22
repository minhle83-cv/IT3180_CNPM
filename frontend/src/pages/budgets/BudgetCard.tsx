import CategoryBadge from '../../components/ui/CategoryBadge'
import Button from '../../components/ui/Button'
import type { AlertLevel, Budget } from '../../types/common'
import { formatMoney } from '../../utils/format'

const levelStyles = {
  NORMAL: { label: 'Bình thường', short: 'Bình thường', badge: 'bg-green-100 text-green-800', bar: 'bg-income' },
  NEAR: { label: 'Gần chạm hạn mức', short: 'Gần hạn mức', badge: 'bg-amber-100 text-amber-900', bar: 'bg-amber-600' },
  OVER: { label: 'Đã đạt hoặc vượt hạn mức', short: 'Hết hạn mức', badge: 'bg-red-100 text-red-800', bar: 'bg-expense' },
} satisfies Record<AlertLevel, { label: string; short: string; badge: string; bar: string }>

export default function BudgetCard({
  budget,
  onEdit,
  onDelete,
}: {
  budget: Budget
  onEdit: () => void
  onDelete: () => void
}) {
  const name = budget.category?.name ?? 'Ngân sách tổng'
  const level = levelStyles[budget.level]
  // Các số nguyên JSON ngoài phạm vi an toàn có thể đã mất độ chính xác khi được đọc.
  const percent = Number.isSafeInteger(budget.percent) ? budget.percent : null
  const percentLabel = percent === null ? 'Tỷ lệ vượt phạm vi hiển thị chính xác' : `${percent}%`
  const progress = percent === null
    ? (budget.level === 'OVER' ? 100 : undefined)
    : Math.max(0, Math.min(percent, 100))
  const spent = Number.isSafeInteger(budget.spent) ? formatMoney(budget.spent) : 'Số tiền đã chi vượt phạm vi hiển thị chính xác'
  const limit = Number.isSafeInteger(budget.limitAmount) ? formatMoney(budget.limitAmount) : 'Hạn mức vượt phạm vi hiển thị chính xác'
  const remaining = Number.isSafeInteger(budget.remaining)
    ? `${budget.remaining < 0 ? 'Đã vượt' : 'Còn lại'} ${formatMoney(Math.abs(budget.remaining))}`
    : 'Chênh lệch vượt phạm vi hiển thị chính xác'

  return (
    <article aria-labelledby={`budget-${budget.id}`} className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={`budget-${budget.id}`} className="flex min-w-0 items-center gap-2 font-semibold">
          <CategoryBadge name={budget.category?.icon ?? 'wallet'} />
          <span className="wrap-anywhere">{name}</span>
        </h3>
        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${level.badge}`}>{level.short}</span>
      </div>
      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
        <p><strong>{spent}</strong> <span className="text-slate-600">/ {limit}</span></p>
        <span className="font-medium tabular-nums">{percentLabel}</span>
      </div>
      <div
        role="progressbar"
        aria-label={`Tiến độ ${name}`}
        aria-valuenow={progress}
        aria-valuetext={`${percentLabel}, ${level.label}`}
        className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"
      >
        <div className={`h-full rounded-full ${level.bar}`} style={{ width: `${progress ?? 0}%` }} />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className={`text-sm ${budget.remaining < 0 ? 'text-expense' : 'text-slate-600'}`}>
          {remaining}
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onEdit} aria-label={`Sửa ${name}`}>Sửa</Button>
          <Button variant="secondary" onClick={onDelete} aria-label={`Xóa ${name}`}>Xóa</Button>
        </div>
      </div>
    </article>
  )
}

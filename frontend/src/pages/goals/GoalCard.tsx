import Button from '../../components/ui/Button'
import type { Goal, GoalStatus } from '../../types/common'
import { formatDate, formatMoney } from '../../utils/format'

const statusStyles = {
  IN_PROGRESS: { label: 'Đang thực hiện', badge: 'bg-teal-100 text-teal-900', bar: 'bg-brand' },
  COMPLETED: { label: 'Hoàn thành', badge: 'bg-green-100 text-green-800', bar: 'bg-income' },
  OVERDUE: { label: 'Quá hạn', badge: 'bg-red-100 text-red-800', bar: 'bg-expense' },
} satisfies Record<GoalStatus, { label: string; badge: string; bar: string }>

type Props = {
  goal: Goal
  onDeposit: () => void
  onHistory: () => void
  onEdit: () => void
  onDelete: () => void
}

export default function GoalCard({ goal, onDeposit, onHistory, onEdit, onDelete }: Props) {
  const status = statusStyles[goal.status]
  const completed = goal.status === 'COMPLETED'
  const progress = Math.min(goal.percent, 100)

  return (
    <article
      aria-labelledby={`goal-${goal.id}`}
      className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-4"
    >
      <div className="flex items-start justify-between gap-2">
        <h2 id={`goal-${goal.id}`} className="min-w-0 font-semibold wrap-anywhere">
          {goal.name}
        </h2>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${status.badge}`}>{status.label}</span>
      </div>

      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
        <p>
          <strong>{formatMoney(goal.currentAmount)}</strong>{' '}
          <span className="text-slate-600">/ {formatMoney(goal.targetAmount)}</span>
        </p>
        <span className="font-medium tabular-nums">{goal.percent}%</span>
      </div>
      <div
        role="progressbar"
        aria-label={`Tiến độ ${goal.name}`}
        aria-valuenow={progress}
        aria-valuetext={`${goal.percent}%, ${status.label}`}
        className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"
      >
        <div className={`h-full rounded-full ${status.bar}`} style={{ width: `${progress}%` }} />
      </div>

      <dl className="mt-4 mb-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-slate-600">Hạn</dt>
        <dd className="text-right">{formatDate(goal.deadline)}</dd>
        {!completed && (
          <>
            <dt className="text-slate-600">Còn thiếu</dt>
            <dd className="text-right">{formatMoney(goal.remaining)}</dd>
          </>
        )}
        {goal.status === 'IN_PROGRESS' && (
          <>
            <dt className="text-slate-600">Nên nạp mỗi tháng</dt>
            <dd className="text-right font-medium text-brand">{formatMoney(goal.monthlySuggestion)}</dd>
          </>
        )}
      </dl>

      <div className="mt-auto flex flex-wrap gap-2">
        {!completed && (
          <Button onClick={onDeposit} aria-label={`Nạp tiền vào ${goal.name}`}>
            Nạp tiền
          </Button>
        )}
        <Button variant="secondary" onClick={onHistory} aria-label={`Lịch sử nạp của ${goal.name}`}>
          Lịch sử
        </Button>
        <Button variant="secondary" onClick={onEdit} aria-label={`Sửa ${goal.name}`}>
          Sửa
        </Button>
        <Button variant="secondary" onClick={onDelete} aria-label={`Xóa ${goal.name}`}>
          Xóa
        </Button>
      </div>
    </article>
  )
}

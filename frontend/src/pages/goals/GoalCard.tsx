import { History, Pencil, Trash2 } from 'lucide-react'
import Button from '../../components/ui/Button'
import type { Goal, GoalStatus } from '../../types/common'
import { formatDate, formatMoney } from '../../utils/format'

const statusStyles = {
  IN_PROGRESS: { label: 'Đang thực hiện', badge: 'bg-teal-100 text-teal-900', ring: 'stroke-brand' },
  COMPLETED: { label: 'Hoàn thành', badge: 'bg-green-100 text-green-800', ring: 'stroke-income' },
  OVERDUE: { label: 'Quá hạn', badge: 'bg-red-100 text-red-800', ring: 'stroke-expense' },
} satisfies Record<GoalStatus, { label: string; badge: string; ring: string }>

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
      className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <h2 id={`goal-${goal.id}`} className="min-w-0 font-semibold wrap-anywhere">
          {goal.name}
        </h2>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${status.badge}`}>{status.label}</span>
      </div>

      <div
        role="progressbar"
        aria-label={`Tiến độ ${goal.name}`}
        aria-valuenow={progress}
        aria-valuetext={`${goal.percent}%, ${status.label}`}
        className="relative mx-auto mt-4 size-32"
      >
        <svg viewBox="0 0 36 36" className="size-full -rotate-90" aria-hidden>
          <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3" className="stroke-slate-100" />
          {progress > 0 && (
            <circle
              cx="18"
              cy="18"
              r="15.5"
              fill="none"
              strokeWidth="3"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={`${progress} 100`}
              className={status.ring}
            />
          )}
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-2xl font-bold tabular-nums">
          {goal.percent}%
        </span>
      </div>
      <p className="mt-3 text-center text-sm">
        <strong className="text-base">{formatMoney(goal.currentAmount)}</strong>{' '}
        <span className="text-slate-600">/ {formatMoney(goal.targetAmount)}</span>
      </p>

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
          <Button onClick={onDeposit} aria-label={`Nạp tiền vào ${goal.name}`} className="flex-1">
            Nạp tiền
          </Button>
        )}
        <Button variant="secondary" onClick={onHistory} aria-label={`Lịch sử nạp của ${goal.name}`} title="Lịch sử nạp" className="px-3">
          <History size={16} aria-hidden />
        </Button>
        <Button variant="secondary" onClick={onEdit} aria-label={`Sửa ${goal.name}`} title="Sửa" className="px-3">
          <Pencil size={16} aria-hidden />
        </Button>
        <Button variant="secondary" onClick={onDelete} aria-label={`Xóa ${goal.name}`} title="Xóa" className="px-3">
          <Trash2 size={16} aria-hidden />
        </Button>
      </div>
    </article>
  )
}

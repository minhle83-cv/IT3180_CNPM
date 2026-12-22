import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import type { CategoryBreakdownItem } from '../../types/report'
import { formatCompactVnd } from '../../pages/reports/dateRange'
import { formatMoney } from '../../utils/format'
import EmptyState from '../ui/EmptyState'

const PALETTE = [
  '#0f766e',
  '#2563eb',
  '#d97706',
  '#dc2626',
  '#7c3aed',
  '#0891b2',
  '#65a30d',
  '#db2777',
  '#475569',
  '#ea580c',
]

type Props = {
  data: CategoryBreakdownItem[]
  emptyMessage?: string
  height?: number
}

export default function CategoryPieChart({
  data,
  emptyMessage = 'Chưa có dữ liệu phân bổ theo danh mục',
  height = 240,
}: Props) {
  const total = data.reduce((sum, item) => sum + item.amount, 0)

  if (data.length === 0 || total === 0) {
    return <EmptyState message={emptyMessage} />
  }

  const chartData = data.map((item) => ({
    name: item.category.name,
    value: item.amount,
    percent: item.percent,
  }))

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
      <div
        className="relative mx-auto min-w-38 flex-[1_1_9.5rem]"
        style={{ height }}
        aria-label="Biểu đồ tỷ trọng theo danh mục"
      >
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xs text-slate-500">Tổng</span>
          <span className="font-bold tabular-nums">{formatCompactVnd(total)}</span>
        </div>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={74}
              paddingAngle={2}
            >
              {chartData.map((entry, index) => (
                <Cell key={entry.name} fill={PALETTE[index % PALETTE.length]} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value, name) => [formatMoney(Number(value ?? 0)), String(name ?? '')]}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <ul className="min-w-0 flex-[1_1_15rem] text-sm">
        {data.map((item, index) => (
          <li key={item.category.id} className="flex items-center gap-2 py-1.5">
            <span
              aria-hidden
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: PALETTE[index % PALETTE.length] }}
            />
            <span className="min-w-0 flex-1 truncate">{item.category.name}</span>
            <span className="shrink-0 text-slate-500 tabular-nums">{formatMoney(item.amount)}</span>
            <span className="w-12 shrink-0 text-right font-semibold tabular-nums">
              {item.percent.toFixed(1).replace('.', ',')}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

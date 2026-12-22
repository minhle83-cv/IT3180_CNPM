import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import type { CategoryBreakdownItem } from '../../types/report'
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
    <div className="space-y-4">
      <div style={{ width: '100%', height }} aria-label="Biểu đồ tỷ trọng theo danh mục">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={56}
              outerRadius={88}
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

      <ul className="grid gap-2 text-sm sm:grid-cols-2">
        {data.map((item, index) => (
          <li
            key={item.category.id}
            className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden
                className="size-3 shrink-0 rounded-full"
                style={{ backgroundColor: PALETTE[index % PALETTE.length] }}
              />
              <span className="truncate text-slate-800">{item.category.name}</span>
            </span>
            <span className="shrink-0 text-right tabular-nums">
              <span className="font-medium text-slate-900">{formatMoney(item.amount)}</span>
              <span className="ml-1.5 text-xs text-slate-500">
                {item.percent.toFixed(1).replace('.', ',')}%
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

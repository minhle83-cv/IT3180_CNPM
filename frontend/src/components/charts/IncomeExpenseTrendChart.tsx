import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatChartPeriod, formatCompactVnd } from '../../pages/reports/dateRange'
import type { TrendPoint } from '../../types/report'
import { formatMoney } from '../../utils/format'
import EmptyState from '../ui/EmptyState'

type Props = {
  data: TrendPoint[]
  emptyMessage?: string
  height?: number
}

export default function IncomeExpenseTrendChart({
  data,
  emptyMessage = 'Chưa có dữ liệu thu chi trong kỳ này',
  height = 280,
}: Props) {
  const hasValues = data.some((point) => point.income !== 0 || point.expense !== 0)

  if (data.length === 0 || !hasValues) {
    return <EmptyState message={emptyMessage} />
  }

  return (
    <div style={{ width: '100%', height }} aria-label="Biểu đồ thu chi theo thời gian">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#e2e9ef" />
          <XAxis
            dataKey="period"
            tickFormatter={formatChartPeriod}
            tick={{ fontSize: 12, fill: '#475569' }}
            minTickGap={16}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(value: number) => formatCompactVnd(value)}
            tick={{ fontSize: 12, fill: '#475569' }}
            width={56}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            labelFormatter={(label) => `Kỳ: ${formatChartPeriod(String(label ?? ''))}`}
            formatter={(value, name) => [
              formatMoney(Number(value ?? 0)),
              name === 'income' ? 'Thu nhập' : 'Chi tiêu',
            ]}
          />
          <Legend
            itemSorter={null}
            iconType="circle"
            iconSize={9}
            formatter={(value: string) => (
              <span className="text-sm text-slate-600">{value === 'income' ? 'Thu nhập' : 'Chi tiêu'}</span>
            )}
          />
          <Bar dataKey="income" name="income" fill="#0d9488" radius={[4, 4, 0, 0]} maxBarSize={28} />
          <Bar dataKey="expense" name="expense" fill="#e8735a" radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

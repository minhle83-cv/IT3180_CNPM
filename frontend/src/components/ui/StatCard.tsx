import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

const tones = {
  income: { icon: 'bg-emerald-50 text-income', value: 'text-income' },
  expense: { icon: 'bg-red-50 text-expense', value: 'text-expense' },
  neutral: { icon: 'bg-brand-soft text-brand', value: 'text-slate-900' },
}

type Props = {
  label: string
  value: string
  icon: LucideIcon
  tone?: keyof typeof tones
  children?: ReactNode
}

export default function StatCard({ label, value, icon: Icon, tone = 'neutral', children }: Props) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <span className={`flex size-9 items-center justify-center rounded-lg ${tones[tone].icon}`}>
          <Icon size={18} aria-hidden />
        </span>
        <p className="text-sm font-medium text-slate-500">{label}</p>
      </div>
      <p className={`mt-3 text-2xl font-bold tracking-tight tabular-nums ${tones[tone].value}`}>{value}</p>
      {children && <div className="mt-2 text-xs text-slate-500">{children}</div>}
    </div>
  )
}

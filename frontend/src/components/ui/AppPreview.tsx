import {
  ArrowDownLeft,
  ArrowUpRight,
  ChartColumn,
  LayoutDashboard,
  PiggyBank,
  Receipt,
  TrendingUp,
  Wallet,
} from 'lucide-react'

const stats = [
  { icon: ArrowDownLeft, label: 'Tổng thu', value: '24.350.000 đ', color: 'text-income' },
  { icon: ArrowUpRight, label: 'Tổng chi', value: '14.820.000 đ', color: 'text-expense' },
  { icon: Wallet, label: 'Số dư', value: '9.530.000 đ', color: 'text-brand' },
]
const bars = [
  [51, 38],
  [68, 49],
  [58, 45],
  [82, 57],
  [72, 51],
  [94, 73],
]
const box = 'min-w-0 rounded-lg border border-slate-200 bg-white p-2.5'

/** Hình vẽ minh họa trang tổng quan, dùng ở trang chào mừng và đăng nhập. Số liệu là ví dụ. */
export default function AppPreview() {
  return (
    <div
      role="img"
      aria-label="Hình minh họa trang tổng quan của FinTrack, số liệu là ví dụ"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-[0_20px_70px_#1b414830]"
    >
      <div className="flex h-10 items-center gap-1.5 border-b border-slate-200 px-3.5 text-[11px] text-slate-500">
        <i className="size-2 rounded-full bg-[#f28b81]" />
        <i className="size-2 rounded-full bg-[#ebc768]" />
        <i className="size-2 rounded-full bg-[#64c5ab]" />
        <span className="ml-2">FinTrack · Hình minh họa</span>
      </div>
      <div className="flex bg-slate-50">
        <div className="hidden w-12 shrink-0 flex-col items-center gap-4 border-r border-slate-200 bg-white pt-3.5 text-slate-500 sm:flex">
          <span className="flex size-7 items-center justify-center rounded-lg bg-brand text-white">
            <TrendingUp size={15} />
          </span>
          {[LayoutDashboard, Receipt, Wallet, PiggyBank, ChartColumn].map((Icon, index) => (
            <Icon key={index} size={15} />
          ))}
        </div>
        <div className="grid min-w-0 flex-1 gap-2.5 p-3 sm:p-4">
          <p className="text-base font-bold tracking-tight sm:text-lg">Xin chào, Minh Anh!</p>
          <div className="grid grid-cols-3 gap-2">
            {stats.map(({ icon: Icon, label, value, color }) => (
              <div key={label} className={box}>
                <Icon size={14} className={color} />
                <p className="mt-1 text-[10px] text-slate-500">{label}</p>
                <p className="truncate text-[10px] font-bold tabular-nums sm:text-sm">{value}</p>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-[1.35fr_1fr] gap-2">
            <div className={box}>
              <p className="text-[11px] font-semibold">Thu và chi</p>
              <div className="mt-2 flex h-32 items-end justify-around border-b border-slate-200">
                {bars.map(([income, expense]) => (
                  <div key={income} className="flex h-full w-[12%] max-w-7 items-end gap-0.5">
                    <span className="w-1/2 rounded-t bg-teal-600" style={{ height: `${income}%` }} />
                    <span className="w-1/2 rounded-t bg-[#8dd9cc]" style={{ height: `${expense}%` }} />
                  </div>
                ))}
              </div>
            </div>
            <div className={box}>
              <p className="text-[11px] font-semibold">Chi theo danh mục</p>
              <div className="mx-auto mt-2 flex aspect-square w-full max-w-28 items-center justify-center rounded-full bg-[conic-gradient(#0d9488_0_37%,#66b9e5_37%_61%,#a78bfa_61%_81%,#f7b366_81%)]">
                <div className="flex aspect-square w-[70%] flex-col items-center justify-center rounded-full bg-white">
                  <span className="text-[9px] text-slate-500">Tổng chi</span>
                  <b className="text-xs">14,8 tr</b>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

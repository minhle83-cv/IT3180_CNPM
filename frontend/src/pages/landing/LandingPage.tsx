import { ArrowRight, ChartPie, PiggyBank, Receipt, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router'
import AppPreview from '../../components/ui/AppPreview'
import Brand from '../../components/ui/Brand'

const features = [
  {
    icon: Receipt,
    title: 'Theo dõi giao dịch',
    text: 'Ghi thu chi nhanh, tra cứu theo danh mục, thời gian và ghi chú.',
  },
  {
    icon: ChartPie,
    title: 'Kiểm soát ngân sách',
    text: 'Đặt hạn mức cho từng danh mục và nhận cảnh báo khi sắp chạm mức.',
  },
  {
    icon: PiggyBank,
    title: 'Tiết kiệm có mục tiêu',
    text: 'Đặt đích đến, nạp dần và biết mỗi tháng nên để dành bao nhiêu.',
  },
]

const wrap = 'mx-auto w-full max-w-6xl px-5 md:px-8'
const primary =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand px-5 text-sm font-semibold text-white shadow-sm hover:bg-brand-dark'
const secondary =
  'inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold hover:bg-slate-100'

/** Trang chào mừng cho khách. Người đã đăng nhập không tới đây, xem router/HomeRedirect. */
export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className={`${wrap} flex min-h-18 items-center justify-between gap-4`}>
          <Brand />
          <nav aria-label="Trang chào mừng" className="flex items-center gap-2 text-sm font-medium sm:gap-6">
            <a href="#tinh-nang" className="hidden rounded text-slate-600 hover:text-brand md:inline">
              Tính năng
            </a>
            <Link to="/login" className="rounded-lg px-2 py-2.5 whitespace-nowrap text-slate-700 hover:text-brand">
              Đăng nhập
            </Link>
            <Link to="/register" className={`${primary} max-sm:hidden`}>
              Bắt đầu <ArrowRight size={16} aria-hidden />
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className={`${wrap} grid items-center gap-12 py-14 lg:grid-cols-[0.85fr_1.15fr] lg:py-24`}>
          <div>
            <p className="inline-flex rounded-full bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand-dark">
              Quản lý tài chính cá nhân
            </p>
            <h1 className="mt-5 text-4xl leading-[1.15] font-extrabold tracking-tight text-balance sm:text-5xl">
              Hiểu tiền của bạn. <span className="block text-brand">Làm chủ chi tiêu.</span>
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-slate-600 sm:text-lg">
              Ghi lại thu chi, đặt ngân sách và theo dõi mục tiêu tiết kiệm trong một nơi. Mỗi khoản tiền đều có kế
              hoạch rõ ràng.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/register" className={primary}>
                Tạo tài khoản <ArrowRight size={16} aria-hidden />
              </Link>
              <Link to="/login" className={secondary}>
                Đăng nhập
              </Link>
            </div>
            <p className="mt-5 flex items-center gap-2 text-sm text-slate-500">
              <ShieldCheck size={16} className="shrink-0 text-brand" aria-hidden />
              Dữ liệu của bạn chỉ mình bạn xem được
            </p>
          </div>
          <AppPreview />
        </section>

        <section id="tinh-nang" className="border-y border-slate-200 bg-white py-16">
          <div className={wrap}>
            <h2 className="text-center text-3xl font-bold tracking-tight">Mọi khoản tiền, một kế hoạch</h2>
            <p className="mt-2 text-center text-slate-500">Biết tiền đi đâu và đang tiến gần mục tiêu nào.</p>
            <ul className="mt-9 grid gap-5 md:grid-cols-3">
              {features.map(({ icon: Icon, title, text }) => (
                <li key={title} className="rounded-xl border border-slate-200 p-6 shadow-sm">
                  <span className="flex size-11 items-center justify-center rounded-lg bg-brand-soft text-brand">
                    <Icon size={22} aria-hidden />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className={`${wrap} flex flex-wrap items-center justify-between gap-4 py-6 text-sm text-slate-500`}>
        <Brand />
        <span>Quản lý tài chính cá nhân</span>
      </footer>
    </div>
  )
}

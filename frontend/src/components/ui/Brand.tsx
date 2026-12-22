import { TrendingUp } from 'lucide-react'
import { Link } from 'react-router'

/** Bấm vào thì về "/": khách thấy trang chào mừng, người đã đăng nhập vào thẳng trang chính. */
export default function Brand() {
  return (
    <Link to="/" aria-label="FinTrack, trang chủ" className="inline-flex items-center gap-2.5 rounded-lg">
      <span className="flex size-9 items-center justify-center rounded-lg bg-brand text-white shadow-sm">
        <TrendingUp size={20} strokeWidth={2.4} aria-hidden />
      </span>
      <span className="text-xl font-bold tracking-tight text-slate-900">
        Fin<span className="text-brand">Track</span>
      </span>
    </Link>
  )
}

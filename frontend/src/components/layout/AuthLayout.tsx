import { Suspense } from 'react'
import { Navigate, Outlet } from 'react-router'
import { useAuthStore } from '../../store/authStore'
import { homePath } from '../../utils/homePath'
import AppPreview from '../ui/AppPreview'
import Brand from '../ui/Brand'
import Spinner from '../ui/Spinner'

/** Khung cho đăng nhập, đăng ký, quên mật khẩu. Đã đăng nhập thì chuyển về trang chính. */
export default function AuthLayout() {
  const { token, user } = useAuthStore()
  if (token) return <Navigate to={homePath(user?.role)} replace />
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-2">
      <div className="flex min-w-0 flex-col p-5 sm:p-8">
        <header>
          <Brand />
        </header>
        <main className="m-auto w-full max-w-md py-10 [&_h1]:text-3xl [&_h1]:font-bold [&_h1]:tracking-tight">
          <Suspense fallback={<Spinner />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <aside className="hidden flex-col justify-center gap-9 bg-[radial-gradient(circle_at_60%_45%,#1b8075,#0b4f4b_60%,#133b45)] p-12 text-white lg:flex">
        <div>
          <p className="text-4xl leading-tight font-bold tracking-tight">
            Biết tiền đi đâu.
            <br />
            An tâm với kế hoạch.
          </p>
          <p className="mt-3 text-teal-50">Theo dõi thu chi và tiến độ tiết kiệm trong cùng một nơi.</p>
        </div>
        <div className="-rotate-2">
          <AppPreview />
        </div>
      </aside>
    </div>
  )
}

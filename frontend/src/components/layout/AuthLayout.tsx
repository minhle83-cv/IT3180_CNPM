import { Suspense } from 'react'
import { Navigate, Outlet } from 'react-router'
import { useAuthStore } from '../../store/authStore'
import { homePath } from '../../utils/homePath'
import Spinner from '../ui/Spinner'

/** Khung cho đăng nhập, đăng ký, quên mật khẩu. Đã đăng nhập thì chuyển về trang chính. */
export default function AuthLayout() {
  const { token, user } = useAuthStore()
  if (token) return <Navigate to={homePath(user?.role)} replace />
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-4">
      <p className="text-2xl font-bold text-brand">FinTrack</p>
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <Suspense fallback={<Spinner />}>
          <Outlet />
        </Suspense>
      </div>
    </main>
  )
}

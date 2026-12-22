import { lazy, Suspense } from 'react'
import { Navigate } from 'react-router'
import Spinner from '../components/ui/Spinner'
import { useAuthStore } from '../store/authStore'
import { homePath } from '../utils/homePath'

const LandingPage = lazy(() => import('../pages/landing/LandingPage'))

/** Trang "/": khách thấy trang chào mừng, người đã đăng nhập vào thẳng trang chính. */
export default function HomeRedirect() {
  const { token, user } = useAuthStore()
  if (token) return <Navigate to={homePath(user?.role)} replace />
  return (
    <Suspense fallback={<Spinner />}>
      <LandingPage />
    </Suspense>
  )
}

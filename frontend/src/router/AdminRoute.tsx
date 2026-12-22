import { Navigate, Outlet } from 'react-router'
import { useAuthStore } from '../store/authStore'

/** Đặt bên trong PrivateRoute. Chỉ để tiện dùng, backend vẫn kiểm tra lại vai trò. */
export default function AdminRoute() {
  const role = useAuthStore((state) => state.user?.role)
  return role === 'ADMIN' ? <Outlet /> : <Navigate to="/dashboard" replace />
}

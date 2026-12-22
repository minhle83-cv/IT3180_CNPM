import { Navigate } from 'react-router'
import { useAuthStore } from '../store/authStore'
import { homePath } from '../utils/homePath'

export default function HomeRedirect() {
  const { token, user } = useAuthStore()
  return <Navigate to={token ? homePath(user?.role) : '/login'} replace />
}

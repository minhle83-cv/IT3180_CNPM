import { toast } from 'sonner'
import { request } from '../../api/axiosClient'
import Button from '../../components/ui/Button'
import { useAuthStore } from '../../store/authStore'
import type { Role, User } from '../../types/common'
import { getApiError } from '../../utils/apiError'

// TRANG TẠM để vào thử các trang khác khi chưa có đăng nhập thật. Trúc thay toàn bộ file này.
export default function LoginPage() {
  const login = useAuthStore((state) => state.login)

  async function enter(role: Role) {
    try {
      const { token, user } = await request<{ token: string; user: User }>({
        method: 'POST',
        url: '/auth/dev-login',
        params: { role },
      })
      login(token, user)
    } catch (error) {
      toast.error(getApiError(error).message)
    }
  }

  return (
    <section className="space-y-3">
      <h1 className="text-xl font-semibold">Đăng nhập thử</h1>
      <p className="text-sm text-slate-600">Chỉ dùng khi phát triển. Backend phải chạy với profile dev.</p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => enter('USER')}>Vào với vai trò Người dùng</Button>
        <Button variant="secondary" onClick={() => enter('ADMIN')}>
          Vào với vai trò Quản trị
        </Button>
      </div>
    </section>
  )
}

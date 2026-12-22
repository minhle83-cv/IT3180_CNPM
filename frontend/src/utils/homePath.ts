import type { Role } from '../types/common'

/** Trang đầu tiên sau khi đăng nhập. */
export const homePath = (role: Role | undefined) => (role === 'ADMIN' ? '/admin' : '/dashboard')

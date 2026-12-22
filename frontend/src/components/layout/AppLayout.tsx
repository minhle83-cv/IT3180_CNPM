import { LogOut, UserRound } from 'lucide-react'
import { Suspense } from 'react'
import { Link, NavLink, Outlet } from 'react-router'
import { useAuthStore } from '../../store/authStore'
import Spinner from '../ui/Spinner'
import { adminNav, userNav } from './navItems'
import NotificationBell from './NotificationBell'

export default function AppLayout() {
  const { user, logout } = useAuthStore()
  const isAdmin = user?.role === 'ADMIN'
  const items = isAdmin ? adminNav : userNav

  return (
    <div className="min-h-screen md:flex">
      <aside className="border-b border-slate-200 bg-white md:sticky md:top-0 md:h-screen md:w-56 md:shrink-0 md:border-r md:border-b-0">
        <p className="px-4 pt-4 text-xl font-bold text-brand">FinTrack</p>
        <nav aria-label="Menu chính" className="flex gap-1 overflow-x-auto p-2 md:flex-col">
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/admin'}
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-lg px-3 py-2 text-sm whitespace-nowrap ${
                  isActive ? 'bg-brand text-white' : 'text-slate-700 hover:bg-slate-100'
                }`
              }
            >
              <Icon size={18} aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-end gap-2 border-b border-slate-200 bg-white px-4 py-2">
          {!isAdmin && <NotificationBell />}
          <Link to="/profile" className="flex items-center gap-2 rounded-lg p-2 text-sm hover:bg-slate-100">
            <UserRound size={18} aria-hidden />
            <span className="max-w-40 truncate">{user?.fullName ?? 'Hồ sơ'}</span>
          </Link>
          <button type="button" onClick={logout} aria-label="Đăng xuất" className="rounded-lg p-2 hover:bg-slate-100">
            <LogOut size={18} aria-hidden />
          </button>
        </header>
        <main className="mx-auto max-w-6xl p-4 md:p-6">
          <Suspense fallback={<Spinner />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}

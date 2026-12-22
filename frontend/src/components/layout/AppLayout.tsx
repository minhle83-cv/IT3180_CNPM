import { LogOut } from 'lucide-react'
import { Suspense, useEffect, useRef } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { useAuthStore } from '../../store/authStore'
import Brand from '../ui/Brand'
import Spinner from '../ui/Spinner'
import { adminNav, userNav } from './navItems'
import NotificationBell from './NotificationBell'

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()

export default function AppLayout() {
  const { user, logout } = useAuthStore()
  const { pathname } = useLocation()
  const navRef = useRef<HTMLElement>(null)
  const isAdmin = user?.role === 'ADMIN'
  const items = isAdmin ? adminNav : userNav
  const fullName = user?.fullName ?? 'Hồ sơ'

  // Trên điện thoại menu cuộn ngang: kéo mục đang mở vào tầm nhìn.
  useEffect(() => {
    const nav = navRef.current
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]')
    if (nav && active) nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2
  }, [pathname])

  return (
    <div className="relative min-h-screen md:flex">
      <aside className="border-b border-slate-200 bg-white md:sticky md:top-0 md:flex md:h-screen md:w-60 md:shrink-0 md:flex-col md:border-r md:border-b-0">
        <div className="flex h-16 items-center px-4 md:px-5">
          <Brand />
        </div>
        <nav
          ref={navRef}
          aria-label="Menu chính"
          className="relative flex gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:pt-4"
        >
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/admin'}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm whitespace-nowrap ${
                  isActive
                    ? 'bg-brand-soft font-semibold text-brand-dark'
                    : 'font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Icon size={19} aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="absolute top-0 right-0 flex h-16 items-center justify-end gap-1 px-3 md:static md:border-b md:border-slate-200 md:bg-white md:px-6">
          {!isAdmin && <NotificationBell />}
          <Link
            to="/profile"
            aria-label={`Hồ sơ của ${fullName}`}
            className="flex min-h-11 items-center gap-2.5 rounded-lg px-2 text-sm font-medium hover:bg-slate-100"
          >
            <span
              aria-hidden
              className="flex size-8 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand-dark"
            >
              {initials(fullName)}
            </span>
            <span className="hidden max-w-44 truncate md:inline">{fullName}</span>
          </Link>
          <button
            type="button"
            onClick={logout}
            aria-label="Đăng xuất"
            title="Đăng xuất"
            className="flex size-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
          >
            <LogOut size={18} aria-hidden />
          </button>
        </header>
        <main className="mx-auto max-w-6xl p-4 md:p-8">
          <Suspense fallback={<Spinner />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}

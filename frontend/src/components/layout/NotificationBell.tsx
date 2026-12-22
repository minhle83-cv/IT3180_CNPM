import { Bell } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useLocation } from 'react-router'
import { useAuthStore } from '../../store/authStore'
import { useNotificationStore } from '../../store/notificationStore'

export default function NotificationBell() {
  const location = useLocation()
  const userId = useAuthStore((state) => state.user?.id)
  const unread = useNotificationStore((state) => state.unread)
  const refresh = useNotificationStore((state) => state.refresh)

  useEffect(() => {
    if (userId !== undefined) void refresh()
  }, [location, userId, refresh])

  return (
    <Link
      to="/notifications"
      aria-label={unread > 0 ? `Thông báo, ${unread} chưa đọc` : 'Thông báo'}
      className="relative flex size-10 shrink-0 items-center justify-center rounded-lg hover:bg-slate-100"
    >
      <Bell size={20} aria-hidden />
      {unread > 0 && (
        <span
          aria-hidden
          className="absolute top-0.5 right-0.5 min-w-4 rounded-full bg-expense px-0.5 text-center text-[10px] leading-4 font-semibold text-white ring-2 ring-white"
        >
          {unread > 99 ? '99+' : unread}
        </span>
      )}
    </Link>
  )
}

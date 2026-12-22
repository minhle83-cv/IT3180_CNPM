import { Bell } from 'lucide-react'
import { Link } from 'react-router'

// Đạt phụ trách: hiện số chưa đọc từ notificationStore và làm mới khi chuyển trang.
export default function NotificationBell() {
  return (
    <Link to="/notifications" aria-label="Thông báo" className="rounded-lg p-2 hover:bg-slate-100">
      <Bell size={18} aria-hidden />
    </Link>
  )
}

import { useEffect, useState } from 'react'
import { ArrowLeftRight, ArrowRight, BarChart3, FolderKanban, UserCheck, UserPlus, Users } from 'lucide-react'
import { Link } from 'react-router'
import { adminApi } from '../../api/adminApi'
import ErrorState from '../../components/ui/ErrorState'
import PageHeader from '../../components/ui/PageHeader'
import Spinner from '../../components/ui/Spinner'
import type { AdminOverview } from '../../types/admin'
import { getApiError } from '../../utils/apiError'

const numberFormat = new Intl.NumberFormat('vi-VN')

export default function AdminOverviewPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    adminApi
      .getOverview()
      .then((res) => {
        if (cancelled) return
        setOverview(res)
        setLoadError(null)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setLoadError(getApiError(error).message)
      })
      .finally(() => {
        if (cancelled) return
        setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [reloadKey])

  function handleRetry() {
    setLoading(true)
    setLoadError(null)
    setReloadKey((prev) => prev + 1)
  }

  if (loading) return <Spinner />

  if (loadError || !overview) {
    return (
      <section>
        <PageHeader title="Tổng quan hệ thống" />
        <ErrorState
          message={loadError ?? 'Không thể tải tổng quan hệ thống'}
          onRetry={handleRetry}
        />
      </section>
    )
  }

  const cards = [
    {
      label: 'Tổng người dùng',
      value: overview.totalUsers,
      hint: 'Không tính tài khoản đã xóa',
      icon: Users,
    },
    {
      label: 'Đang hoạt động',
      value: overview.activeUsers,
      hint: 'Tài khoản trạng thái ACTIVE',
      icon: UserCheck,
    },
    {
      label: 'Người dùng mới tháng này',
      value: overview.newUsersThisMonth,
      hint: 'Đăng ký trong tháng hiện tại',
      icon: UserPlus,
    },
    {
      label: 'Tổng số giao dịch',
      value: overview.totalTransactions,
      hint: 'Số liệu cộng gộp toàn hệ thống',
      icon: ArrowLeftRight,
    },
    {
      label: 'Giao dịch tháng này',
      value: overview.transactionsThisMonth,
      hint: 'Ghi nhận trong tháng hiện tại',
      icon: BarChart3,
    },
  ]

  const quickLinks = [
    {
      to: '/admin/users',
      title: 'Quản lý người dùng',
      description: 'Tìm kiếm, xem số lượng giao dịch, khóa/mở khóa và xóa mềm tài khoản.',
      icon: Users,
    },
    {
      to: '/admin/categories',
      title: 'Quản lý danh mục hệ thống',
      description: 'Thêm, sửa, ẩn hoặc hiện lại các danh mục dùng chung.',
      icon: FolderKanban,
    },
    {
      to: '/admin/reports',
      title: 'Báo cáo hệ thống',
      description: 'Xem thống kê cộng gộp theo ngày hoặc tháng và xuất file CSV.',
      icon: BarChart3,
    },
  ]

  return (
    <section className="space-y-6">
      <PageHeader title="Tổng quan hệ thống" />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(({ label, value, hint, icon: Icon }) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm text-slate-500">{label}</p>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-brand">
                <Icon size={18} aria-hidden />
              </span>
            </div>
            <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
              {numberFormat.format(value)}
            </p>
            <p className="mt-1 text-xs text-slate-500">{hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {quickLinks.map(({ to, title, description, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="group flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors hover:border-brand"
          >
            <div className="space-y-2">
              <span className="flex size-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700 group-hover:bg-teal-50 group-hover:text-brand">
                <Icon size={20} aria-hidden />
              </span>
              <h2 className="text-base font-semibold text-slate-900">{title}</h2>
              <p className="text-sm text-slate-600">{description}</p>
            </div>
            <span className="inline-flex items-center gap-1 text-sm font-medium text-brand">
              Mở trang
              <ArrowRight size={14} aria-hidden />
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}

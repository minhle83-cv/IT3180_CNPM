import { type FormEvent, useEffect, useState } from 'react'
import { Eye, Lock, Trash2, Unlock } from 'lucide-react'
import { toast } from 'sonner'
import { adminApi } from '../../api/adminApi'
import { inputClass } from '../../components/form/FormField'
import Button from '../../components/ui/Button'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import EmptyState from '../../components/ui/EmptyState'
import ErrorState from '../../components/ui/ErrorState'
import Modal from '../../components/ui/Modal'
import PageHeader from '../../components/ui/PageHeader'
import Pagination from '../../components/ui/Pagination'
import Spinner from '../../components/ui/Spinner'
import type { AdminUser, AdminUserDetail } from '../../types/admin'
import type { Page, UserStatus } from '../../types/common'
import { getApiError } from '../../utils/apiError'
import { formatDate, formatDateTime } from '../../utils/format'

const STATUS_META: Record<UserStatus, { label: string; badge: string }> = {
  ACTIVE: { label: 'Đang hoạt động', badge: 'bg-emerald-50 text-emerald-700' },
  LOCKED: { label: 'Đã khóa', badge: 'bg-amber-50 text-amber-800' },
  DELETED: { label: 'Đã xóa', badge: 'bg-slate-200 text-slate-700' },
}

type ConfirmAction =
  | { kind: 'LOCK'; user: AdminUser }
  | { kind: 'DELETE'; user: AdminUser }

export default function AdminUsersPage() {
  const [queryInput, setQueryInput] = useState('')
  const [appliedQuery, setAppliedQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<UserStatus | ''>('')
  const [page, setPage] = useState(0)
  const [reloadKey, setReloadKey] = useState(0)

  const [data, setData] = useState<Page<AdminUser> | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [selectedUserId, setSelectedUserId] = useState<number | null>(null)
  const [detail, setDetail] = useState<AdminUserDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)

  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null)
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    adminApi
      .listUsers({
        q: appliedQuery.trim() || undefined,
        status: statusFilter || undefined,
        page,
        size: 20,
      })
      .then((res) => {
        if (cancelled) return
        setData(res)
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
  }, [appliedQuery, statusFilter, page, reloadKey])

  useEffect(() => {
    if (selectedUserId === null) return
    let cancelled = false
    adminApi
      .getUserDetail(selectedUserId)
      .then((res) => {
        if (cancelled) return
        setDetail(res)
        setDetailError(null)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setDetailError(getApiError(error).message)
      })
      .finally(() => {
        if (cancelled) return
        setDetailLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [selectedUserId])

  function reload() {
    setLoading(true)
    setLoadError(null)
    setReloadKey((prev) => prev + 1)
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setLoadError(null)
    setPage(0)
    setAppliedQuery(queryInput)
  }

  function handleStatusChange(next: string) {
    setLoading(true)
    setLoadError(null)
    setPage(0)
    setStatusFilter(next as UserStatus | '')
  }

  function openDetail(id: number) {
    setDetail(null)
    setDetailError(null)
    setDetailLoading(true)
    setSelectedUserId(id)
  }

  async function handleUnlock(user: AdminUser) {
    setActionLoadingId(user.id)
    try {
      await adminApi.updateUserStatus(user.id, 'ACTIVE')
      toast.success(`Đã mở khóa tài khoản ${user.fullName}`)
      reload()
    } catch (error) {
      toast.error(getApiError(error).message)
    } finally {
      setActionLoadingId(null)
    }
  }

  async function handleConfirmAction() {
    if (!confirmAction) return
    const { kind, user } = confirmAction
    setActionLoadingId(user.id)

    try {
      if (kind === 'LOCK') {
        await adminApi.updateUserStatus(user.id, 'LOCKED')
        toast.success(`Đã khóa tài khoản ${user.fullName}`)
      } else {
        await adminApi.deleteUser(user.id)
        toast.success(`Đã xóa tài khoản ${user.fullName}`)
      }
      setConfirmAction(null)
      reload()
    } catch (error) {
      toast.error(getApiError(error).message)
    } finally {
      setActionLoadingId(null)
    }
  }

  function renderActions(user: AdminUser) {
    const canModify = user.role !== 'ADMIN' && user.status !== 'DELETED'
    const busy = actionLoadingId === user.id

    return (
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => openDetail(user.id)}
          aria-label={`Xem chi tiết ${user.fullName}`}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
        >
          <Eye size={14} aria-hidden />
          Chi tiết
        </button>

        {canModify && user.status === 'ACTIVE' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirmAction({ kind: 'LOCK', user })}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-60"
          >
            <Lock size={14} aria-hidden />
            Khóa
          </button>
        )}

        {canModify && user.status === 'LOCKED' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => handleUnlock(user)}
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-60"
          >
            <Unlock size={14} aria-hidden />
            Mở khóa
          </button>
        )}

        {canModify && (
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirmAction({ kind: 'DELETE', user })}
            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-expense hover:bg-red-100 disabled:opacity-60"
          >
            <Trash2 size={14} aria-hidden />
            Xóa
          </button>
        )}
      </div>
    )
  }

  return (
    <section className="space-y-6">
      <PageHeader title="Quản lý người dùng" description="Tìm kiếm, khóa, mở khóa và xóa tài khoản." />

      <form
        onSubmit={handleSearch}
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-[1fr_240px_auto] lg:items-end"
      >
        <div className="space-y-1">
          <label htmlFor="adminUserSearch" className="text-sm font-medium text-slate-700">
            Tìm kiếm
          </label>
          <input
            id="adminUserSearch"
            type="search"
            placeholder="Nhập tên hoặc email..."
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="adminUserStatus" className="text-sm font-medium text-slate-700">
            Trạng thái
          </label>
          <select
            id="adminUserStatus"
            value={statusFilter}
            onChange={(e) => handleStatusChange(e.target.value)}
            className={inputClass}
          >
            <option value="">Tất cả (trừ đã xóa)</option>
            <option value="ACTIVE">Đang hoạt động</option>
            <option value="LOCKED">Đã khóa</option>
            <option value="DELETED">Đã xóa</option>
          </select>
        </div>

        <Button type="submit" className="w-full lg:w-auto">
          Tìm kiếm
        </Button>
      </form>

      {loading ? (
        <Spinner />
      ) : loadError || !data ? (
        <ErrorState message={loadError ?? 'Không thể tải danh sách người dùng'} onRetry={reload} />
      ) : data.items.length === 0 ? (
        <EmptyState message="Không tìm thấy người dùng phù hợp" />
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Người dùng</th>
                  <th className="px-4 py-3 font-medium">Vai trò</th>
                  <th className="px-4 py-3 font-medium">Trạng thái</th>
                  <th className="px-4 py-3 font-medium">Ngày tạo</th>
                  <th className="px-4 py-3 font-medium">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((user) => {
                  const statusMeta = STATUS_META[user.status]
                  return (
                    <tr key={user.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{user.fullName}</p>
                        <p className="text-xs text-slate-500">{user.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            user.role === 'ADMIN'
                              ? 'bg-teal-50 text-brand'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {user.role === 'ADMIN' ? 'Quản trị viên' : 'Người dùng'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusMeta.badge}`}>
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 tabular-nums">
                        {formatDateTime(user.createdAt)}
                      </td>
                      <td className="px-4 py-3">{renderActions(user)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <ul className="space-y-3 md:hidden">
            {data.items.map((user) => {
              const statusMeta = STATUS_META[user.status]
              return (
                <li
                  key={user.id}
                  className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900">{user.fullName}</p>
                      <p className="break-all text-xs text-slate-500">{user.email}</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${statusMeta.badge}`}>
                      {statusMeta.label}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <span>{user.role === 'ADMIN' ? 'Quản trị viên' : 'Người dùng'}</span>
                    <span>{formatDateTime(user.createdAt)}</span>
                  </div>
                  {renderActions(user)}
                </li>
              )
            })}
          </ul>

          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            onChange={(nextPage) => {
              setLoading(true)
              setPage(nextPage)
            }}
          />
        </>
      )}

      {selectedUserId !== null && (
        <Modal
          title="Chi tiết người dùng"
          onClose={() => {
            setSelectedUserId(null)
            setDetail(null)
            setDetailError(null)
          }}
        >
          {detailLoading ? (
            <Spinner />
          ) : detailError || !detail ? (
            <ErrorState message={detailError ?? 'Không thể tải thông tin người dùng'} />
          ) : (
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="sm:col-span-2">
                <dt className="text-slate-500">Họ và tên</dt>
                <dd className="font-medium text-slate-900">{detail.fullName}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-500">Email</dt>
                <dd className="break-all font-medium text-slate-900">{detail.email}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Vai trò</dt>
                <dd className="font-medium text-slate-900">
                  {detail.role === 'ADMIN' ? 'Quản trị viên' : 'Người dùng'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Trạng thái</dt>
                <dd className="font-medium text-slate-900">{STATUS_META[detail.status].label}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Ngày tạo</dt>
                <dd className="font-medium text-slate-900">{formatDateTime(detail.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Số giao dịch</dt>
                <dd className="font-medium text-slate-900 tabular-nums">{detail.transactionCount}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-500">Hoạt động gần nhất</dt>
                <dd className="font-medium text-slate-900">
                  {detail.lastActivityDate ? formatDate(detail.lastActivityDate) : 'Chưa có hoạt động'}
                </dd>
              </div>
            </dl>
          )}
        </Modal>
      )}

      {confirmAction && (
        <ConfirmDialog
          title={confirmAction.kind === 'LOCK' ? 'Khóa tài khoản' : 'Xóa tài khoản'}
          message={
            confirmAction.kind === 'LOCK'
              ? `Bạn có chắc muốn khóa tài khoản "${confirmAction.user.fullName}" (${confirmAction.user.email})? Người dùng sẽ bị đăng xuất ngay lập tức.`
              : `Bạn có chắc muốn xóa tài khoản "${confirmAction.user.fullName}" (${confirmAction.user.email})? Tài khoản sẽ bị xóa mềm và không thể đăng ký lại bằng email này.`
          }
          confirmLabel={confirmAction.kind === 'LOCK' ? 'Khóa tài khoản' : 'Xóa tài khoản'}
          loading={actionLoadingId === confirmAction.user.id}
          onConfirm={handleConfirmAction}
          onClose={() => setConfirmAction(null)}
        />
      )}
    </section>
  )
}

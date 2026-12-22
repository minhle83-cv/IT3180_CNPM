import { Pencil, Plus, RotateCcw, Search, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { categoryApi } from '../../api/categoryApi'
import {
  transactionApi,
  type TransactionChangeResult,
  type TransactionFilter,
} from '../../api/transactionApi'
import { inputClass } from '../../components/form/FormField'
import Button from '../../components/ui/Button'
import CategoryIcon from '../../components/ui/CategoryIcon'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import EmptyState from '../../components/ui/EmptyState'
import ErrorState from '../../components/ui/ErrorState'
import PageHeader from '../../components/ui/PageHeader'
import Pagination from '../../components/ui/Pagination'
import Spinner from '../../components/ui/Spinner'
import type { Category, Transaction, TxnType } from '../../types/common'
import { getApiError } from '../../utils/apiError'
import { showBudgetAlerts } from '../../utils/budgetAlerts'
import { formatDate, formatMoney, todayIso } from '../../utils/format'
import TransactionFormModal from './TransactionFormModal'

type DateMode = 'month' | 'range'

const PAGE_SIZE = 20
const MONTHS = Array.from({ length: 12 }, (_, idx) => idx + 1)

function getCurrentMonthYear() {
  const [yearStr, monthStr] = todayIso().split('-')
  return { year: Number(yearStr), month: Number(monthStr) }
}

export default function TransactionsPage() {
  const initialDate = useMemo(() => getCurrentMonthYear(), [])

  const [dateMode, setDateMode] = useState<DateMode>('month')
  const [month, setMonth] = useState(initialDate.month)
  const [year, setYear] = useState(initialDate.year)
  const [from, setFrom] = useState(`${initialDate.year}-${String(initialDate.month).padStart(2, '0')}-01`)
  const [to, setTo] = useState(todayIso())
  const [typeFilter, setTypeFilter] = useState<TxnType | ''>('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)

  const [categories, setCategories] = useState<Category[]>([])
  const [items, setItems] = useState<Transaction[]>([])
  const [totalItems, setTotalItems] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalIncome, setTotalIncome] = useState(0)
  const [totalExpense, setTotalExpense] = useState(0)

  const [loadedKey, setLoadedKey] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Transaction | null>(null)
  const [deleting, setDeleting] = useState<Transaction | null>(null)
  const [deletingBusy, setDeletingBusy] = useState(false)

  const yearOptions = useMemo(() => {
    const base = initialDate.year
    return Array.from({ length: 7 }, (_, i) => base - 5 + i)
  }, [initialDate.year])

  const filterCategories = useMemo(() => {
    if (!typeFilter) return categories
    return categories.filter((c) => c.type === typeFilter)
  }, [categories, typeFilter])

  const dateRangeInvalid = dateMode === 'range' && Boolean(from && to && from > to)

  const requestParams = useMemo<TransactionFilter>(() => {
    const params: TransactionFilter = { page, size: PAGE_SIZE }
    if (dateMode === 'month') {
      params.month = month
      params.year = year
    } else {
      if (from) params.from = from
      if (to) params.to = to
    }
    if (typeFilter) params.type = typeFilter
    if (categoryFilter) params.categoryId = Number(categoryFilter)
    if (query) params.q = query
    return params
  }, [categoryFilter, dateMode, from, month, page, query, to, typeFilter, year])

  const requestKey = `${reloadTick}:${JSON.stringify(requestParams)}`
  const loading = !dateRangeInvalid && loadedKey !== requestKey
  const displayError = dateRangeInvalid ? 'Ngày bắt đầu không được lớn hơn ngày kết thúc' : error

  // Chờ 350ms sau khi ngừng gõ tìm kiếm mới gọi API.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = searchInput.trim()
      setQuery((prev) => {
        if (prev === next) return prev
        setPage(0)
        return next
      })
    }, 350)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  // Tải cả danh mục đã ẩn để lọc và giữ tên khi sửa giao dịch cũ.
  useEffect(() => {
    let active = true
    categoryApi
      .list({ includeHidden: true })
      .then((data) => {
        if (active) setCategories(data)
      })
      .catch(() => {
        // Không chặn trang giao dịch nếu tải danh mục tạm lỗi.
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (dateRangeInvalid) return
    let active = true
    transactionApi
      .list(requestParams)
      .then((data) => {
        if (!active) return
        setItems(data.items)
        setTotalItems(data.totalItems)
        setTotalPages(data.totalPages)
        setTotalIncome(data.totalIncome)
        setTotalExpense(data.totalExpense)
        setError(null)
        setLoadedKey(requestKey)
      })
      .catch((err) => {
        if (!active) return
        setError(getApiError(err).message)
        setLoadedKey(requestKey)
      })
    return () => {
      active = false
    }
  }, [dateRangeInvalid, requestKey, requestParams])

  const hasActiveFilter =
    dateMode === 'range' ||
    month !== initialDate.month ||
    year !== initialDate.year ||
    typeFilter !== '' ||
    categoryFilter !== '' ||
    searchInput.trim() !== ''

  function resetFilters() {
    setDateMode('month')
    setMonth(initialDate.month)
    setYear(initialDate.year)
    setFrom(`${initialDate.year}-${String(initialDate.month).padStart(2, '0')}-01`)
    setTo(todayIso())
    setTypeFilter('')
    setCategoryFilter('')
    setSearchInput('')
    setQuery('')
    setPage(0)
  }

  function openCreate() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(transaction: Transaction) {
    setEditing(transaction)
    setFormOpen(true)
  }

  function handleSaved(result: TransactionChangeResult, isEdit: boolean) {
    setFormOpen(false)
    setEditing(null)
    toast.success(isEdit ? 'Đã cập nhật giao dịch' : 'Đã thêm giao dịch')
    showBudgetAlerts(result.alerts)
    setReloadTick((tick) => tick + 1)
  }

  async function confirmDelete() {
    if (!deleting) return
    setDeletingBusy(true)
    try {
      await transactionApi.remove(deleting.id)
      toast.success('Đã xóa giao dịch')
      setDeleting(null)
      if (items.length === 1 && page > 0) {
        setPage((prev) => prev - 1)
      } else {
        setReloadTick((tick) => tick + 1)
      }
    } catch (err) {
      toast.error(getApiError(err).message)
    } finally {
      setDeletingBusy(false)
    }
  }

  const balance = totalIncome - totalExpense

  return (
    <div className="space-y-4">
      <PageHeader
        title="Giao dịch"
        actions={
          <Button onClick={openCreate}>
            <Plus size={16} aria-hidden />
            Thêm giao dịch
          </Button>
        }
      />

      {/* Tổng hợp thu chi trên toàn bộ kết quả lọc */}
      <section aria-label="Tổng hợp thu chi" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Tổng thu</p>
          <p className="mt-1 text-lg font-semibold text-income">+{formatMoney(totalIncome)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Tổng chi</p>
          <p className="mt-1 text-lg font-semibold text-expense">-{formatMoney(totalExpense)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Chênh lệch</p>
          <p
            className={`mt-1 text-lg font-semibold ${
              balance > 0 ? 'text-income' : balance < 0 ? 'text-expense' : 'text-slate-900'
            }`}
          >
            {balance > 0 ? `+${formatMoney(balance)}` : formatMoney(balance)}
          </p>
        </div>
      </section>

      {/* Bộ lọc */}
      <section aria-label="Bộ lọc giao dịch" className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="space-y-1">
            <label htmlFor="filter-date-mode" className="text-xs font-medium text-slate-600">
              Kiểu thời gian
            </label>
            <select
              id="filter-date-mode"
              value={dateMode}
              onChange={(event) => {
                setDateMode(event.target.value as DateMode)
                setPage(0)
              }}
              className={inputClass}
            >
              <option value="month">Theo tháng</option>
              <option value="range">Khoảng ngày</option>
            </select>
          </div>

          {dateMode === 'month' ? (
            <>
              <div className="space-y-1">
                <label htmlFor="filter-month" className="text-xs font-medium text-slate-600">
                  Tháng
                </label>
                <select
                  id="filter-month"
                  value={month}
                  onChange={(event) => {
                    setMonth(Number(event.target.value))
                    setPage(0)
                  }}
                  className={inputClass}
                >
                  {MONTHS.map((m) => (
                    <option key={m} value={m}>
                      Tháng {m}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="filter-year" className="text-xs font-medium text-slate-600">
                  Năm
                </label>
                <select
                  id="filter-year"
                  value={year}
                  onChange={(event) => {
                    setYear(Number(event.target.value))
                    setPage(0)
                  }}
                  className={inputClass}
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1">
                <label htmlFor="filter-from" className="text-xs font-medium text-slate-600">
                  Từ ngày
                </label>
                <input
                  id="filter-from"
                  type="date"
                  value={from}
                  onChange={(event) => {
                    setFrom(event.target.value)
                    setPage(0)
                  }}
                  className={inputClass}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="filter-to" className="text-xs font-medium text-slate-600">
                  Đến ngày
                </label>
                <input
                  id="filter-to"
                  type="date"
                  value={to}
                  onChange={(event) => {
                    setTo(event.target.value)
                    setPage(0)
                  }}
                  className={inputClass}
                />
              </div>
            </>
          )}

          <div className="space-y-1">
            <label htmlFor="filter-type" className="text-xs font-medium text-slate-600">
              Loại
            </label>
            <select
              id="filter-type"
              value={typeFilter}
              onChange={(event) => {
                setTypeFilter(event.target.value as TxnType | '')
                setCategoryFilter('')
                setPage(0)
              }}
              className={inputClass}
            >
              <option value="">Tất cả</option>
              <option value="EXPENSE">Chi tiêu</option>
              <option value="INCOME">Thu nhập</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="filter-category" className="text-xs font-medium text-slate-600">
              Danh mục
            </label>
            <select
              id="filter-category"
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value)
                setPage(0)
              }}
              className={inputClass}
            >
              <option value="">Tất cả danh mục</option>
              {filterCategories.map((cat) => (
                <option key={cat.id} value={String(cat.id)}>
                  {cat.name}
                  {cat.hidden ? ' (đã ẩn)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="filter-search" className="text-xs font-medium text-slate-600">
              Tìm ghi chú
            </label>
            <div className="relative">
              <Search
                size={15}
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
              />
              <input
                id="filter-search"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Tìm không dấu..."
                className={`${inputClass} pl-9`}
              />
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>{loading ? 'Đang tải...' : `Tìm thấy ${totalItems} giao dịch`}</span>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-medium text-brand hover:text-brand-dark"
            >
              <RotateCcw size={14} aria-hidden />
              Xóa bộ lọc
            </button>
          )}
        </div>
      </section>

      {/* Danh sách giao dịch */}
      {loading ? (
        <Spinner />
      ) : displayError ? (
        <ErrorState message={displayError} onRetry={() => setReloadTick((tick) => tick + 1)} />
      ) : items.length === 0 ? (
        <EmptyState
          message={
            hasActiveFilter
              ? 'Không có giao dịch phù hợp với bộ lọc hiện tại.'
              : 'Bạn chưa có giao dịch nào trong kỳ này.'
          }
          action={
            hasActiveFilter ? (
              <Button variant="secondary" onClick={resetFilters}>
                Xóa bộ lọc
              </Button>
            ) : (
              <Button onClick={openCreate}>Thêm giao dịch đầu tiên</Button>
            )
          }
        />
      ) : (
        <>
          {/* Bảng cho màn hình lớn */}
          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <tr>
                  <th className="px-4 py-3">Ngày</th>
                  <th className="px-4 py-3">Danh mục</th>
                  <th className="px-4 py-3">Ghi chú</th>
                  <th className="px-4 py-3">Loại</th>
                  <th className="px-4 py-3 text-right">Số tiền</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((txn) => (
                  <tr key={txn.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700">{formatDate(txn.txnDate)}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="inline-flex items-center gap-2 font-medium text-slate-900">
                        <span className="flex size-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                          <CategoryIcon name={txn.category.icon} size={15} />
                        </span>
                        {txn.category.name}
                      </span>
                    </td>
                    <td className="max-w-xs truncate px-4 py-3 text-slate-600">{txn.note || '—'}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                          txn.type === 'INCOME' ? 'bg-green-50 text-income' : 'bg-red-50 text-expense'
                        }`}
                      >
                        {txn.type === 'INCOME' ? 'Thu' : 'Chi'}
                      </span>
                    </td>
                    <td
                      className={`whitespace-nowrap px-4 py-3 text-right font-semibold ${
                        txn.type === 'INCOME' ? 'text-income' : 'text-expense'
                      }`}
                    >
                      {txn.type === 'INCOME' ? '+' : '-'}
                      {formatMoney(txn.amount)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(txn)}
                          aria-label={`Sửa giao dịch ${txn.category.name} ngày ${formatDate(txn.txnDate)}`}
                          className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Pencil size={16} aria-hidden />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(txn)}
                          aria-label={`Xóa giao dịch ${txn.category.name} ngày ${formatDate(txn.txnDate)}`}
                          className="rounded-lg p-1.5 text-slate-600 hover:bg-red-50 hover:text-expense"
                        >
                          <Trash2 size={16} aria-hidden />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Danh sách thẻ cho màn hình nhỏ (360px) */}
          <ul className="space-y-2 md:hidden" aria-label="Danh sách giao dịch">
            {items.map((txn) => (
              <li key={txn.id} className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                      <CategoryIcon name={txn.category.icon} size={18} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{txn.category.name}</p>
                      <p className="text-xs text-slate-500">{formatDate(txn.txnDate)}</p>
                    </div>
                  </div>
                  <p
                    className={`shrink-0 text-sm font-semibold ${
                      txn.type === 'INCOME' ? 'text-income' : 'text-expense'
                    }`}
                  >
                    {txn.type === 'INCOME' ? '+' : '-'}
                    {formatMoney(txn.amount)}
                  </p>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                  <p className="min-w-0 truncate text-xs text-slate-600">{txn.note || 'Không có ghi chú'}</p>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(txn)}
                      aria-label={`Sửa giao dịch ${txn.category.name} ngày ${formatDate(txn.txnDate)}`}
                      className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
                    >
                      <Pencil size={15} aria-hidden />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(txn)}
                      aria-label={`Xóa giao dịch ${txn.category.name} ngày ${formatDate(txn.txnDate)}`}
                      className="rounded-lg p-1.5 text-slate-600 hover:bg-red-50 hover:text-expense"
                    >
                      <Trash2 size={15} aria-hidden />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        </>
      )}

      {formOpen && (
        <TransactionFormModal
          initial={editing}
          categories={categories}
          onSaved={handleSaved}
          onClose={() => {
            setFormOpen(false)
            setEditing(null)
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Xóa giao dịch"
          message={`Bạn chắc chắn muốn xóa giao dịch ${deleting.category.name} (${formatMoney(
            deleting.amount,
          )}) ngày ${formatDate(deleting.txnDate)}?`}
          confirmLabel="Xóa"
          loading={deletingBusy}
          onConfirm={() => void confirmDelete()}
          onClose={() => {
            if (!deletingBusy) setDeleting(null)
          }}
        />
      )}
    </div>
  )
}

import { Eye, EyeOff, Lock, Pencil, Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { categoryApi } from '../../api/categoryApi'
import Button from '../../components/ui/Button'
import CategoryIcon from '../../components/ui/CategoryIcon'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import EmptyState from '../../components/ui/EmptyState'
import ErrorState from '../../components/ui/ErrorState'
import PageHeader from '../../components/ui/PageHeader'
import Spinner from '../../components/ui/Spinner'
import type { Category, TxnType } from '../../types/common'
import { getApiError } from '../../utils/apiError'
import CategoryFormModal from './CategoryFormModal'

type TypeFilter = 'ALL' | TxnType

const typeOptions: { value: TypeFilter; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'EXPENSE', label: 'Chi tiêu' },
  { value: 'INCOME', label: 'Thu nhập' },
]

export default function CategoriesPage() {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL')
  const [includeHidden, setIncludeHidden] = useState(false)
  const [categories, setCategories] = useState<Category[]>([])
  const [loadedKey, setLoadedKey] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [hiding, setHiding] = useState<Category | null>(null)
  const [actionBusyId, setActionBusyId] = useState<number | null>(null)

  const requestKey = `${reloadTick}:${typeFilter}:${includeHidden}`
  const loading = loadedKey !== requestKey

  useEffect(() => {
    let active = true
    const params = {
      type: typeFilter === 'ALL' ? undefined : typeFilter,
      includeHidden,
    }
    categoryApi
      .list(params)
      .then((data) => {
        if (!active) return
        setCategories(data)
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
  }, [includeHidden, requestKey, typeFilter])

  const myCategories = useMemo(() => categories.filter((c) => !c.system), [categories])
  const systemCategories = useMemo(() => categories.filter((c) => c.system), [categories])

  function openCreate() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(category: Category) {
    setEditing(category)
    setFormOpen(true)
  }

  function handleSaved(_category: Category, isEdit: boolean) {
    setFormOpen(false)
    setEditing(null)
    toast.success(isEdit ? 'Đã cập nhật danh mục' : 'Đã thêm danh mục')
    setReloadTick((tick) => tick + 1)
  }

  async function confirmHide() {
    if (!hiding) return
    setActionBusyId(hiding.id)
    try {
      await categoryApi.hide(hiding.id)
      toast.success('Đã ẩn danh mục')
      setHiding(null)
      setReloadTick((tick) => tick + 1)
    } catch (err) {
      toast.error(getApiError(err).message)
    } finally {
      setActionBusyId(null)
    }
  }

  async function handleUnhide(category: Category) {
    setActionBusyId(category.id)
    try {
      await categoryApi.update(category.id, {
        name: category.name,
        icon: category.icon,
        hidden: false,
      })
      toast.success('Đã hiện lại danh mục')
      setReloadTick((tick) => tick + 1)
    } catch (err) {
      toast.error(getApiError(err).message)
    } finally {
      setActionBusyId(null)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Danh mục"
        actions={
          <Button onClick={openCreate}>
            <Plus size={16} aria-hidden />
            Thêm danh mục
          </Button>
        }
      />

      {/* Bộ lọc */}
      <section
        aria-label="Bộ lọc danh mục"
        className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc theo loại danh mục">
          {typeOptions.map((opt) => {
            const active = typeFilter === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => setTypeFilter(opt.value)}
                className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                  active
                    ? 'border-brand bg-teal-50 text-brand'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            )
          })}
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={includeHidden}
            onChange={(event) => setIncludeHidden(event.target.checked)}
            className="size-4 accent-brand"
          />
          <span>Hiện danh mục đã ẩn</span>
        </label>
      </section>

      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadTick((tick) => tick + 1)} />
      ) : (
        <>
          {/* Danh mục cá nhân */}
          <section aria-labelledby="my-categories-heading" className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 id="my-categories-heading" className="text-base font-semibold text-slate-900">
                Danh mục của tôi
              </h2>
              <span className="text-xs text-slate-500">{myCategories.length} danh mục</span>
            </div>

            {myCategories.length === 0 ? (
              <EmptyState
                message={
                  typeFilter === 'ALL'
                    ? 'Bạn chưa tạo danh mục cá nhân nào.'
                    : `Bạn chưa có danh mục cá nhân nào thuộc loại ${typeFilter === 'INCOME' ? 'Thu nhập' : 'Chi tiêu'}.`
                }
                action={<Button onClick={openCreate}>Thêm danh mục</Button>}
              />
            ) : (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {myCategories.map((cat) => {
                  const busy = actionBusyId === cat.id
                  return (
                    <li
                      key={cat.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border bg-white p-3.5 ${
                        cat.hidden ? 'border-dashed border-slate-300 opacity-75' : 'border-slate-200'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-brand">
                          <CategoryIcon name={cat.icon} size={18} />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">{cat.name}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                                cat.type === 'INCOME' ? 'bg-green-50 text-income' : 'bg-red-50 text-expense'
                              }`}
                            >
                              {cat.type === 'INCOME' ? 'Thu' : 'Chi'}
                            </span>
                            {cat.hidden && (
                              <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                                Đã ẩn
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => openEdit(cat)}
                          aria-label={`Sửa danh mục ${cat.name}`}
                          className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
                        >
                          <Pencil size={16} aria-hidden />
                        </button>
                        {cat.hidden ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleUnhide(cat)}
                            aria-label={`Hiện lại danh mục ${cat.name}`}
                            title="Hiện lại"
                            className="rounded-lg p-1.5 text-brand hover:bg-teal-50 disabled:opacity-50"
                          >
                            <Eye size={16} aria-hidden />
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setHiding(cat)}
                            aria-label={`Ẩn danh mục ${cat.name}`}
                            title="Ẩn danh mục"
                            className="rounded-lg p-1.5 text-slate-600 hover:bg-red-50 hover:text-expense disabled:opacity-50"
                          >
                            <EyeOff size={16} aria-hidden />
                          </button>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          {/* Danh mục hệ thống (chỉ xem) */}
          <section aria-labelledby="system-categories-heading" className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 id="system-categories-heading" className="text-base font-semibold text-slate-900">
                Danh mục hệ thống
              </h2>
              <span className="text-xs text-slate-500">Chỉ xem · {systemCategories.length} danh mục</span>
            </div>

            {systemCategories.length === 0 ? (
              <EmptyState message="Không có danh mục hệ thống nào phù hợp." />
            ) : (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {systemCategories.map((cat) => (
                  <li
                    key={cat.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white text-slate-600 ring-1 ring-slate-200">
                        <CategoryIcon name={cat.icon} size={18} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">{cat.name}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                              cat.type === 'INCOME' ? 'bg-green-50 text-income' : 'bg-red-50 text-expense'
                            }`}
                          >
                            {cat.type === 'INCOME' ? 'Thu' : 'Chi'}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/70 px-2 py-0.5 text-xs font-medium text-slate-600">
                            {cat.protected && <Lock size={11} aria-hidden />}
                            Hệ thống
                          </span>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {formOpen && (
        <CategoryFormModal
          initial={editing}
          defaultType={typeFilter === 'INCOME' ? 'INCOME' : 'EXPENSE'}
          onSaved={handleSaved}
          onClose={() => {
            setFormOpen(false)
            setEditing(null)
          }}
        />
      )}

      {hiding && (
        <ConfirmDialog
          title="Ẩn danh mục"
          message={`Bạn chắc chắn muốn ẩn danh mục "${hiding.name}"? Các giao dịch cũ vẫn giữ nguyên, bạn có thể hiện lại sau.`}
          confirmLabel="Ẩn danh mục"
          loading={actionBusyId === hiding.id}
          onConfirm={() => void confirmHide()}
          onClose={() => {
            if (actionBusyId !== hiding.id) setHiding(null)
          }}
        />
      )}
    </div>
  )
}

import { type FormEvent, useEffect, useState } from 'react'
import { Eye, EyeOff, Pencil, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { adminApi } from '../../api/adminApi'
import FormField, { inputClass } from '../../components/form/FormField'
import Button from '../../components/ui/Button'
import CategoryIcon, { categoryIconNames } from '../../components/ui/CategoryIcon'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import EmptyState from '../../components/ui/EmptyState'
import ErrorState from '../../components/ui/ErrorState'
import Modal from '../../components/ui/Modal'
import PageHeader from '../../components/ui/PageHeader'
import Spinner from '../../components/ui/Spinner'
import type { Category, TxnType } from '../../types/common'
import { getApiError } from '../../utils/apiError'

type TypeFilter = 'ALL' | TxnType

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL')

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [name, setName] = useState('')
  const [type, setType] = useState<TxnType>('EXPENSE')
  const [icon, setIcon] = useState(categoryIconNames[0] ?? 'tag')
  const [hidden, setHidden] = useState(false)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [hideTarget, setHideTarget] = useState<Category | null>(null)
  const [togglingId, setTogglingId] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    adminApi
      .listCategories()
      .then((res) => {
        if (cancelled) return
        setCategories(res)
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

  function reload() {
    setLoading(true)
    setLoadError(null)
    setReloadKey((prev) => prev + 1)
  }

  function openCreateModal() {
    setEditing(null)
    setName('')
    setType('EXPENSE')
    setIcon(categoryIconNames[0] ?? 'tag')
    setHidden(false)
    setFormErrors({})
    setFormError(null)
    setModalOpen(true)
  }

  function openEditModal(category: Category) {
    setEditing(category)
    setName(category.name)
    setType(category.type)
    setIcon(category.icon)
    setHidden(category.hidden)
    setFormErrors({})
    setFormError(null)
    setModalOpen(true)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedName = name.trim()
    const clientErrors: Record<string, string> = {}

    if (!trimmedName) {
      clientErrors.name = 'Vui lòng nhập tên danh mục'
    } else if (trimmedName.length > 50) {
      clientErrors.name = 'Tên danh mục không được vượt quá 50 ký tự'
    }

    if (Object.keys(clientErrors).length > 0) {
      setFormErrors(clientErrors)
      setFormError(null)
      return
    }

    setFormErrors({})
    setFormError(null)
    setSaving(true)

    try {
      if (editing) {
        await adminApi.updateCategory(editing.id, { name: trimmedName, icon, hidden })
        toast.success('Đã cập nhật danh mục hệ thống')
      } else {
        await adminApi.createCategory({ name: trimmedName, type, icon })
        toast.success('Đã thêm danh mục hệ thống')
      }
      setModalOpen(false)
      reload()
    } catch (error) {
      const err = getApiError(error)
      if (err.status === 400 && Object.keys(err.errors).length > 0) {
        setFormErrors(err.errors)
      } else if (err.status === 409 && err.code === 'CATEGORY_EXISTS') {
        setFormErrors({ name: err.message })
        toast.error(err.message)
      } else {
        setFormError(err.message)
        toast.error(err.message)
      }
    } finally {
      setSaving(false)
    }
  }

  async function handleConfirmHide() {
    if (!hideTarget) return
    setTogglingId(hideTarget.id)
    try {
      await adminApi.hideCategory(hideTarget.id)
      toast.success(`Đã ẩn danh mục "${hideTarget.name}"`)
      setHideTarget(null)
      reload()
    } catch (error) {
      toast.error(getApiError(error).message)
    } finally {
      setTogglingId(null)
    }
  }

  async function handleShowCategory(category: Category) {
    setTogglingId(category.id)
    try {
      await adminApi.updateCategory(category.id, {
        name: category.name,
        icon: category.icon,
        hidden: false,
      })
      toast.success(`Đã hiện lại danh mục "${category.name}"`)
      reload()
    } catch (error) {
      toast.error(getApiError(error).message)
    } finally {
      setTogglingId(null)
    }
  }

  const filtered =
    typeFilter === 'ALL' ? categories : categories.filter((category) => category.type === typeFilter)

  function renderActions(category: Category) {
    if (category.protected) {
      return <span className="text-xs text-slate-500">Không thể sửa, ẩn</span>
    }

    const busy = togglingId === category.id
    return (
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => openEditModal(category)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
        >
          <Pencil size={14} aria-hidden />
          Sửa
        </button>

        {category.hidden ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => handleShowCategory(category)}
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-60"
          >
            <Eye size={14} aria-hidden />
            Hiện lại
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => setHideTarget(category)}
            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-expense hover:bg-red-100 disabled:opacity-60"
          >
            <EyeOff size={14} aria-hidden />
            Ẩn
          </button>
        )}
      </div>
    )
  }

  return (
    <section className="space-y-6">
      <PageHeader
        title="Danh mục hệ thống"
        actions={
          <Button onClick={openCreateModal}>
            <Plus size={16} aria-hidden />
            Thêm danh mục
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Lọc theo loại danh mục">
        {(
          [
            { id: 'ALL', label: 'Tất cả' },
            { id: 'EXPENSE', label: 'Chi tiêu' },
            { id: 'INCOME', label: 'Thu nhập' },
          ] as { id: TypeFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={typeFilter === tab.id}
            onClick={() => setTypeFilter(tab.id)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
              typeFilter === tab.id
                ? 'bg-brand text-white'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={reload} />
      ) : filtered.length === 0 ? (
        <EmptyState message="Chưa có danh mục hệ thống nào trong nhóm này" />
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Danh mục</th>
                  <th className="px-4 py-3 font-medium">Loại</th>
                  <th className="px-4 py-3 font-medium">Trạng thái</th>
                  <th className="px-4 py-3 font-medium">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((category) => (
                  <tr key={category.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                          <CategoryIcon name={category.icon} size={16} />
                        </span>
                        <span className="font-medium text-slate-900">{category.name}</span>
                        {category.protected && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                            Mặc định
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          category.type === 'INCOME'
                            ? 'bg-emerald-50 text-income'
                            : 'bg-red-50 text-expense'
                        }`}
                      >
                        {category.type === 'INCOME' ? 'Thu nhập' : 'Chi tiêu'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          category.hidden
                            ? 'bg-slate-200 text-slate-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {category.hidden ? 'Đã ẩn' : 'Đang hiện'}
                      </span>
                    </td>
                    <td className="px-4 py-3">{renderActions(category)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="space-y-3 md:hidden">
            {filtered.map((category) => (
              <li
                key={category.id}
                className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                      <CategoryIcon name={category.icon} size={16} />
                    </span>
                    <span className="truncate font-medium text-slate-900">{category.name}</span>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                      category.hidden
                        ? 'bg-slate-200 text-slate-700'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {category.hidden ? 'Đã ẩn' : 'Đang hiện'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      category.type === 'INCOME'
                        ? 'bg-emerald-50 text-income'
                        : 'bg-red-50 text-expense'
                    }`}
                  >
                    {category.type === 'INCOME' ? 'Thu nhập' : 'Chi tiêu'}
                  </span>
                  {category.protected && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                      Mặc định
                    </span>
                  )}
                </div>
                {renderActions(category)}
              </li>
            ))}
          </ul>
        </>
      )}

      {modalOpen && (
        <Modal
          title={editing ? 'Sửa danh mục hệ thống' : 'Thêm danh mục hệ thống'}
          onClose={() => setModalOpen(false)}
        >
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-expense/30 bg-expense/5 px-3 py-2 text-sm text-expense"
              >
                {formError}
              </div>
            )}

            <FormField label="Tên danh mục" htmlFor="catName" error={formErrors.name}>
              <input
                id="catName"
                type="text"
                maxLength={50}
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  if (formErrors.name) setFormErrors({})
                }}
                placeholder="Ví dụ: Ăn uống"
                className={inputClass}
              />
            </FormField>

            <FormField label="Loại danh mục" htmlFor="catType">
              <select
                id="catType"
                value={type}
                disabled={Boolean(editing)}
                onChange={(e) => setType(e.target.value === 'INCOME' ? 'INCOME' : 'EXPENSE')}
                className={`${inputClass} disabled:bg-slate-100`}
              >
                <option value="EXPENSE">Chi tiêu</option>
                <option value="INCOME">Thu nhập</option>
              </select>
            </FormField>

            <div className="space-y-2">
              <span className="text-sm font-medium text-slate-700">Biểu tượng</span>
              <div className="grid grid-cols-6 gap-2 sm:grid-cols-8">
                {categoryIconNames.map((iconName) => (
                  <button
                    key={iconName}
                    type="button"
                    onClick={() => setIcon(iconName)}
                    aria-label={`Chọn biểu tượng ${iconName}`}
                    aria-pressed={icon === iconName}
                    className={`flex size-10 items-center justify-center rounded-lg border ${
                      icon === iconName
                        ? 'border-brand bg-teal-50 text-brand'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <CategoryIcon name={iconName} size={18} />
                  </button>
                ))}
              </div>
            </div>

            {editing && (
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={hidden}
                  onChange={(e) => setHidden(e.target.checked)}
                  className="size-4 accent-brand"
                />
                Ẩn danh mục này khỏi danh sách chọn mới
              </label>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setModalOpen(false)}>
                Hủy
              </Button>
              <Button type="submit" loading={saving}>
                {editing ? 'Lưu thay đổi' : 'Tạo danh mục'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {hideTarget && (
        <ConfirmDialog
          title="Ẩn danh mục hệ thống"
          message={`Bạn có chắc muốn ẩn danh mục "${hideTarget.name}"? Các giao dịch cũ vẫn giữ nguyên danh mục này.`}
          confirmLabel="Ẩn danh mục"
          loading={togglingId === hideTarget.id}
          onConfirm={handleConfirmHide}
          onClose={() => setHideTarget(null)}
        />
      )}
    </section>
  )
}

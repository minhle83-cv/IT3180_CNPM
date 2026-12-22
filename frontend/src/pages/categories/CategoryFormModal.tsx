import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { categoryApi } from '../../api/categoryApi'
import FormField, { inputClass } from '../../components/form/FormField'
import Button from '../../components/ui/Button'
import CategoryIcon, { categoryIconNames } from '../../components/ui/CategoryIcon'
import Modal from '../../components/ui/Modal'
import type { Category, TxnType } from '../../types/common'
import { getApiError } from '../../utils/apiError'

const iconLabels: Record<string, string> = {
  utensils: 'Ăn uống',
  'shopping-bag': 'Mua sắm',
  'graduation-cap': 'Học tập',
  bus: 'Di chuyển',
  'gamepad-2': 'Giải trí',
  house: 'Nhà ở',
  receipt: 'Hóa đơn',
  'heart-pulse': 'Sức khỏe',
  wallet: 'Ví tiền',
  gift: 'Quà tặng',
  briefcase: 'Công việc',
  coffee: 'Cà phê',
  plane: 'Du lịch',
  'paw-print': 'Thú cưng',
  tag: 'Nhãn chung',
  ellipsis: 'Khác',
}

type Props = {
  initial: Category | null
  defaultType: TxnType
  onSaved: (category: Category, isEdit: boolean) => void
  onClose: () => void
}

export default function CategoryFormModal({ initial, defaultType, onSaved, onClose }: Props) {
  const isEdit = initial !== null
  const [type, setType] = useState<TxnType>(initial?.type ?? defaultType)
  const [name, setName] = useState(initial?.name ?? '')
  const [icon, setIcon] = useState(initial?.icon ?? categoryIconNames[0] ?? 'tag')
  const [hidden, setHidden] = useState(initial?.hidden ?? false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  function validate(): Record<string, string> {
    const next: Record<string, string> = {}
    const trimmed = name.trim()
    if (!trimmed) {
      next.name = 'Tên không được để trống'
    } else if (trimmed.length > 50) {
      next.name = 'Tên tối đa 50 ký tự'
    }
    if (!icon.trim()) {
      next.icon = 'Chọn biểu tượng'
    }
    return next
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const clientErrors = validate()
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors)
      return
    }

    setErrors({})
    setSaving(true)
    const trimmedName = name.trim()
    try {
      const saved = isEdit
        ? await categoryApi.update(initial.id, { name: trimmedName, icon, hidden })
        : await categoryApi.create({ name: trimmedName, type, icon })
      onSaved(saved, isEdit)
    } catch (error) {
      const apiError = getApiError(error)
      if (apiError.status === 400 && Object.keys(apiError.errors).length > 0) {
        setErrors(apiError.errors)
      } else if (apiError.code === 'CATEGORY_EXISTS') {
        setErrors({ name: apiError.message })
        toast.error(apiError.message)
      } else {
        toast.error(apiError.message)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={isEdit ? 'Sửa danh mục' : 'Thêm danh mục'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="space-y-1">
          <span className="text-sm font-medium">Loại danh mục</span>
          {isEdit ? (
            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
              <span className={type === 'INCOME' ? 'font-medium text-income' : 'font-medium text-expense'}>
                {type === 'INCOME' ? 'Thu nhập' : 'Chi tiêu'}
              </span>
              <span className="text-xs text-slate-500">Không thể đổi sau khi tạo</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Loại danh mục">
              <button
                type="button"
                aria-pressed={type === 'EXPENSE'}
                onClick={() => setType('EXPENSE')}
                className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                  type === 'EXPENSE'
                    ? 'border-expense bg-red-50 text-expense'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                Chi tiêu
              </button>
              <button
                type="button"
                aria-pressed={type === 'INCOME'}
                onClick={() => setType('INCOME')}
                className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                  type === 'INCOME'
                    ? 'border-income bg-green-50 text-income'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                Thu nhập
              </button>
            </div>
          )}
          {errors.type && (
            <p role="alert" className="text-xs text-expense">
              {errors.type}
            </p>
          )}
        </div>

        <FormField label="Tên danh mục" htmlFor="category-name" error={errors.name} hint="Tối đa 50 ký tự">
          <input
            id="category-name"
            type="text"
            maxLength={50}
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              if (errors.name) setErrors((prev) => ({ ...prev, name: '' }))
            }}
            placeholder="Ví dụ: Tiền điện, Thưởng dự án..."
            className={inputClass}
          />
        </FormField>

        <div className="space-y-1.5">
          <span className="text-sm font-medium">Biểu tượng</span>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8" role="group" aria-label="Chọn biểu tượng">
            {categoryIconNames.map((iconName) => {
              const selected = icon === iconName
              return (
                <button
                  key={iconName}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`Biểu tượng ${iconLabels[iconName] ?? iconName}`}
                  title={iconLabels[iconName] ?? iconName}
                  onClick={() => {
                    setIcon(iconName)
                    if (errors.icon) setErrors((prev) => ({ ...prev, icon: '' }))
                  }}
                  className={`flex h-10 items-center justify-center rounded-lg border transition ${
                    selected
                      ? 'border-brand bg-teal-50 text-brand ring-1 ring-brand'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <CategoryIcon name={iconName} size={18} />
                </button>
              )
            })}
          </div>
          {errors.icon && (
            <p role="alert" className="text-xs text-expense">
              {errors.icon}
            </p>
          )}
        </div>

        {isEdit && (
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={hidden}
              onChange={(event) => setHidden(event.target.checked)}
              className="size-4 accent-brand"
            />
            <span>Ẩn danh mục này khỏi danh sách chọn mới</span>
          </label>
        )}

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Hủy
          </Button>
          <Button type="submit" loading={saving}>
            {isEdit ? 'Lưu thay đổi' : 'Thêm danh mục'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

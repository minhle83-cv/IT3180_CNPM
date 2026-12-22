import { useEffect, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { budgetApi, type BudgetPeriod } from '../../api/budgetApi'
import { categoryApi } from '../../api/categoryApi'
import FormField, { inputClass } from '../../components/form/FormField'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import type { Budget, Category } from '../../types/common'
import { getApiError } from '../../utils/apiError'
import { showBudgetAlerts } from '../../utils/budgetAlerts'
import { parseBudgetLimit } from './budgetValidation'

type CategoryState = { items: Category[]; error?: string }

export default function BudgetForm({
  budget,
  period,
  onClose,
  onSaved,
}: {
  budget?: Budget
  period: BudgetPeriod
  onClose: () => void
  onSaved: () => void
}) {
  const [limit, setLimit] = useState(budget ? String(budget.limitAmount) : '')
  const [categoryId, setCategoryId] = useState('')
  const [categories, setCategories] = useState<CategoryState | null>(null)
  const [categoryAttempt, setCategoryAttempt] = useState(0)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (budget) return
    let active = true
    void categoryApi.list({ type: 'EXPENSE' }).then(
      (items) => {
        if (active) setCategories({ items: items.filter((item) => item.type === 'EXPENSE' && !item.hidden) })
      },
      (error: unknown) => {
        if (active) setCategories({ items: [], error: getApiError(error).message })
      },
    )
    return () => { active = false }
  }, [budget, categoryAttempt])

  function close() {
    if (!saving) onClose()
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const limitAmount = parseBudgetLimit(limit)
    if (limitAmount === null) {
      setErrors({ limitAmount: 'Nhập số nguyên từ 1 đến 999.999.999.999 đồng.' })
      return
    }
    setErrors({})
    setSaving(true)
    try {
      const result = budget
        ? await budgetApi.update(budget.id, limitAmount)
        : await budgetApi.create({ ...period, categoryId: categoryId ? Number(categoryId) : null, limitAmount })
      toast.success(budget ? 'Đã cập nhật ngân sách' : 'Đã tạo ngân sách')
      showBudgetAlerts(result.alerts)
      onSaved()
    } catch (error) {
      const apiError = getApiError(error)
      if (apiError.status === 400) {
        const { limitAmount: limitError, categoryId: categoryError } = apiError.errors
        const fieldErrors: Record<string, string> = {}
        if (limitError) fieldErrors.limitAmount = limitError
        if (!budget && categoryError) fieldErrors.categoryId = categoryError
        setErrors(Object.keys(fieldErrors).length > 0 ? fieldErrors : { form: apiError.message })
      } else {
        setErrors({ form: apiError.message })
        toast.error(apiError.message)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={budget ? 'Sửa ngân sách' : 'Tạo ngân sách'} onClose={close}>
      <p className="mb-4 text-sm text-slate-600">
        {budget && <>{budget.category?.name ?? 'Ngân sách tổng'} · </>}
        Tháng {period.month}/{period.year}
      </p>
      <form noValidate onSubmit={save} className="space-y-4">
        {!budget && (
          <FormField label="Danh mục" htmlFor="budget-category" error={errors.categoryId}>
            <select
              id="budget-category"
              className={inputClass}
              value={categoryId}
              disabled={saving}
              aria-invalid={Boolean(errors.categoryId)}
              onChange={(event) => setCategoryId(event.target.value)}
            >
              <option value="">Ngân sách tổng</option>
              {categories?.items.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
            {!categories && <p role="status" className="text-xs text-slate-600">Đang tải danh mục chi…</p>}
            {categories?.error && (
              <div className="flex flex-wrap items-center gap-2">
                <p role="alert" className="text-xs text-expense">Không tải được danh mục chi. {categories.error}</p>
                <Button variant="secondary" disabled={saving} onClick={() => {
                  setCategories(null)
                  setCategoryAttempt((attempt) => attempt + 1)
                }}>Tải lại danh mục</Button>
              </div>
            )}
          </FormField>
        )}
        <FormField label="Hạn mức (đồng)" htmlFor="budget-limit" error={errors.limitAmount}>
          <input
            id="budget-limit"
            className={inputClass}
            inputMode="numeric"
            required
            disabled={saving}
            value={limit}
            aria-invalid={Boolean(errors.limitAmount)}
            onChange={(event) => setLimit(event.target.value)}
          />
        </FormField>
        {errors.form && <p role="alert" className="text-sm text-expense">{errors.form}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" disabled={saving} onClick={close}>Hủy</Button>
          <Button type="submit" loading={saving}>{budget ? 'Lưu thay đổi' : 'Tạo ngân sách'}</Button>
        </div>
      </form>
    </Modal>
  )
}

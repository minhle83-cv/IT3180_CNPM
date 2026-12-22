import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { insightApi } from '../../api/insightApi'
import { transactionApi, type TransactionChangeResult } from '../../api/transactionApi'
import FormField, { inputClass } from '../../components/form/FormField'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import type { Category, Transaction, TxnType } from '../../types/common'
import { getApiError } from '../../utils/apiError'
import { formatMoney, todayIso } from '../../utils/format'

const MAX_AMOUNT = 999_999_999_999

type Props = {
  initial: Transaction | null
  categories: Category[]
  onSaved: (result: TransactionChangeResult, isEdit: boolean) => void
  onClose: () => void
}

export default function TransactionFormModal({ initial, categories, onSaved, onClose }: Props) {
  const isEdit = initial !== null
  const [type, setType] = useState<TxnType>(initial?.type ?? 'EXPENSE')
  const [amountInput, setAmountInput] = useState(initial ? String(initial.amount) : '')
  const [categoryId, setCategoryId] = useState(initial ? String(initial.category.id) : '')
  const [txnDate, setTxnDate] = useState(initial?.txnDate ?? todayIso())
  const [note, setNote] = useState(initial?.note ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [suggestedName, setSuggestedName] = useState<string | null>(null)

  const categoryTouchedRef = useRef(isEdit)

  // Khi sửa giao dịch cũ, vẫn giữ được danh mục đã ẩn của chính giao dịch đó.
  const availableCategories = useMemo(() => {
    const list = categories.filter((c) => c.type === type && (!c.hidden || (initial && c.id === initial.category.id)))
    if (
      initial &&
      initial.type === type &&
      !list.some((c) => c.id === initial.category.id)
    ) {
      return [
        {
          id: initial.category.id,
          name: initial.category.name,
          icon: initial.category.icon,
          type: initial.type,
          system: false,
          hidden: true,
          protected: false,
        },
        ...list,
      ]
    }
    return list
  }, [categories, initial, type])

  const parsedAmount = amountInput ? Number(amountInput) : 0

  function handleTypeChange(nextType: TxnType) {
    if (nextType === type) return
    setType(nextType)
    setErrors((prev) => ({ ...prev, categoryId: '', type: '' }))
    setSuggestedName(null)
    if (isEdit && initial.type === nextType) {
      setCategoryId(String(initial.category.id))
      categoryTouchedRef.current = true
    } else {
      setCategoryId('')
      if (!isEdit) categoryTouchedRef.current = false
    }
  }

  // Chờ người dùng ngừng gõ 400ms rồi mới gọi gợi ý danh mục; lỗi API insight thì bỏ qua.
  useEffect(() => {
    if (isEdit || categoryTouchedRef.current) return
    const trimmed = note.trim()
    if (trimmed.length < 2) return

    let cancelled = false
    const timer = window.setTimeout(() => {
      insightApi
        .suggestCategory(type, trimmed)
        .then((res) => {
          if (cancelled || categoryTouchedRef.current) return
          const suggested = res?.category
          if (!suggested) {
            setSuggestedName(null)
            return
          }
          const usable = availableCategories.some((c) => c.id === suggested.id)
          if (usable) {
            setCategoryId(String(suggested.id))
            setSuggestedName(suggested.name)
            setErrors((prev) => ({ ...prev, categoryId: '' }))
          }
        })
        .catch(() => {
          // API gợi ý lỗi hoặc chưa sẵn sàng thì giữ nguyên form để người dùng chọn tay.
        })
    }, 400)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [availableCategories, isEdit, note, type])

  function validate(): Record<string, string> {
    const next: Record<string, string> = {}
    if (!amountInput || !Number.isInteger(parsedAmount) || parsedAmount <= 0) {
      next.amount = 'Số tiền phải lớn hơn 0'
    } else if (parsedAmount > MAX_AMOUNT) {
      next.amount = 'Số tiền tối đa là 999.999.999.999 đồng'
    }
    if (!categoryId) {
      next.categoryId = 'Chọn danh mục'
    }
    if (!txnDate) {
      next.txnDate = 'Chọn ngày giao dịch'
    } else if (txnDate > todayIso()) {
      next.txnDate = 'Ngày giao dịch không được ở tương lai'
    }
    if (note.length > 255) {
      next.note = 'Ghi chú tối đa 255 ký tự'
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
    const payload = {
      type,
      amount: parsedAmount,
      categoryId: Number(categoryId),
      txnDate,
      note: note.trim() ? note.trim() : null,
    }

    try {
      const result = isEdit
        ? await transactionApi.update(initial.id, payload)
        : await transactionApi.create(payload)
      onSaved(result, isEdit)
    } catch (error) {
      const apiError = getApiError(error)
      if (apiError.status === 400 && Object.keys(apiError.errors).length > 0) {
        setErrors(apiError.errors)
      } else {
        toast.error(apiError.message)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={isEdit ? 'Sửa giao dịch' : 'Thêm giao dịch'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="space-y-1">
          <span className="text-sm font-medium">Loại giao dịch</span>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Loại giao dịch">
            <button
              type="button"
              aria-pressed={type === 'EXPENSE'}
              onClick={() => handleTypeChange('EXPENSE')}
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
              onClick={() => handleTypeChange('INCOME')}
              className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                type === 'INCOME'
                  ? 'border-income bg-green-50 text-income'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Thu nhập
            </button>
          </div>
          {errors.type && (
            <p role="alert" className="text-xs text-expense">
              {errors.type}
            </p>
          )}
        </div>

        <FormField
          label="Số tiền (VND)"
          htmlFor="txn-amount"
          error={errors.amount}
          hint={parsedAmount > 0 && parsedAmount <= MAX_AMOUNT ? formatMoney(parsedAmount) : undefined}
        >
          <input
            id="txn-amount"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={amountInput}
            onChange={(event) => {
              const digits = event.target.value.replace(/\D/g, '')
              setAmountInput(digits)
              if (errors.amount) setErrors((prev) => ({ ...prev, amount: '' }))
            }}
            placeholder="Ví dụ: 50000"
            className={inputClass}
          />
        </FormField>

        <FormField label="Ghi chú" htmlFor="txn-note" error={errors.note}>
          <input
            id="txn-note"
            type="text"
            maxLength={255}
            value={note}
            onChange={(event) => {
              const nextNote = event.target.value
              setNote(nextNote)
              if (nextNote.trim().length < 2 && suggestedName) setSuggestedName(null)
              if (errors.note) setErrors((prev) => ({ ...prev, note: '' }))
            }}
            placeholder="Ví dụ: Cà phê sáng"
            className={inputClass}
          />
        </FormField>

        <FormField
          label="Danh mục"
          htmlFor="txn-category"
          error={errors.categoryId}
          hint={suggestedName ? `Đã gợi ý theo ghi chú: ${suggestedName}` : undefined}
        >
          <select
            id="txn-category"
            value={categoryId}
            onChange={(event) => {
              categoryTouchedRef.current = true
              setSuggestedName(null)
              setCategoryId(event.target.value)
              if (errors.categoryId) setErrors((prev) => ({ ...prev, categoryId: '' }))
            }}
            className={inputClass}
          >
            <option value="">-- Chọn danh mục --</option>
            {availableCategories.map((cat) => (
              <option key={cat.id} value={String(cat.id)}>
                {cat.name}
                {cat.hidden ? ' (đã ẩn)' : ''}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Ngày giao dịch" htmlFor="txn-date" error={errors.txnDate}>
          <input
            id="txn-date"
            type="date"
            max={todayIso()}
            value={txnDate}
            onChange={(event) => {
              setTxnDate(event.target.value)
              if (errors.txnDate) setErrors((prev) => ({ ...prev, txnDate: '' }))
            }}
            className={inputClass}
          />
        </FormField>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Hủy
          </Button>
          <Button type="submit" loading={saving}>
            {isEdit ? 'Lưu thay đổi' : 'Thêm giao dịch'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

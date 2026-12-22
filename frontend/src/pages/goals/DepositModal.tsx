import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { goalApi } from '../../api/goalApi'
import FormField, { inputClass } from '../../components/form/FormField'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import type { Goal } from '../../types/common'
import type { DepositResult } from '../../types/goal'
import { getApiError } from '../../utils/apiError'
import { formatMoney, todayIso } from '../../utils/format'
import { validateDeposit } from './goalValidation'
import MoneyField from './MoneyField'

type Props = { goal: Goal; onDeposited: (result: DepositResult) => void; onClose: () => void }

export default function DepositModal({ goal, onDeposited, onClose }: Props) {
  const [amount, setAmount] = useState('')
  const [depositDate, setDepositDate] = useState(todayIso)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = { amount: Number(amount), depositDate }
    const found = validateDeposit(input, todayIso())
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSaving(true)
    try {
      onDeposited(await goalApi.deposit(goal.id, input))
    } catch (error) {
      const apiError = getApiError(error)
      setErrors(apiError.errors)
      if (Object.keys(apiError.errors).length === 0) toast.error(apiError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title="Nạp tiền" onClose={onClose}>
      <p className="mb-4 text-sm wrap-anywhere text-slate-600">
        Mục tiêu <strong>{goal.name}</strong> còn thiếu <strong>{formatMoney(goal.remaining)}</strong>.
      </p>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <MoneyField
          id="deposit-amount"
          label="Số tiền nạp (đồng)"
          value={amount}
          error={errors.amount}
          onChange={setAmount}
        />
        <FormField label="Ngày nạp" htmlFor="deposit-date" error={errors.depositDate}>
          <input
            id="deposit-date"
            type="date"
            max={todayIso()}
            value={depositDate}
            aria-invalid={Boolean(errors.depositDate)}
            onChange={(event) => setDepositDate(event.target.value)}
            className={inputClass}
          />
        </FormField>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" disabled={saving} onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" loading={saving}>
            Nạp tiền
          </Button>
        </div>
      </form>
    </Modal>
  )
}

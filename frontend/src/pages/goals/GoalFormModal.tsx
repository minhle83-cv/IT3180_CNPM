import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { goalApi } from '../../api/goalApi'
import FormField, { inputClass } from '../../components/form/FormField'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import type { Goal } from '../../types/common'
import { getApiError } from '../../utils/apiError'
import { todayIso } from '../../utils/format'
import { validateGoal } from './goalValidation'
import MoneyField from './MoneyField'

type Props = { initial: Goal | null; onSaved: (goal: Goal) => void; onClose: () => void }

export default function GoalFormModal({ initial, onSaved, onClose }: Props) {
  const [name, setName] = useState(initial?.name ?? '')
  const [target, setTarget] = useState(initial ? String(initial.targetAmount) : '')
  const [deadline, setDeadline] = useState(initial?.deadline ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = { name: name.trim(), targetAmount: Number(target), deadline }
    const found = validateGoal(input, todayIso())
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSaving(true)
    try {
      onSaved(initial ? await goalApi.update(initial.id, input) : await goalApi.create(input))
    } catch (error) {
      const apiError = getApiError(error)
      setErrors(apiError.errors)
      if (Object.keys(apiError.errors).length === 0) toast.error(apiError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={initial ? 'Sửa mục tiêu' : 'Thêm mục tiêu'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField label="Tên mục tiêu" htmlFor="goal-name" error={errors.name}>
          <input
            id="goal-name"
            type="text"
            maxLength={100}
            placeholder="Ví dụ: Mua laptop"
            value={name}
            aria-invalid={Boolean(errors.name)}
            onChange={(event) => setName(event.target.value)}
            className={inputClass}
          />
        </FormField>
        <MoneyField
          id="goal-target"
          label="Số tiền cần đạt (đồng)"
          value={target}
          error={errors.targetAmount}
          onChange={setTarget}
        />
        <FormField label="Hạn hoàn thành" htmlFor="goal-deadline" error={errors.deadline} hint="Phải sau hôm nay">
          <input
            id="goal-deadline"
            type="date"
            value={deadline}
            aria-invalid={Boolean(errors.deadline)}
            onChange={(event) => setDeadline(event.target.value)}
            className={inputClass}
          />
        </FormField>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" disabled={saving} onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" loading={saving}>
            {initial ? 'Lưu thay đổi' : 'Thêm mục tiêu'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

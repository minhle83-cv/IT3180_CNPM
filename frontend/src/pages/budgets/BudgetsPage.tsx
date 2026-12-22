import { Plus } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { budgetApi, type BudgetPeriod } from '../../api/budgetApi'
import FormField, { inputClass } from '../../components/form/FormField'
import Button from '../../components/ui/Button'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import EmptyState from '../../components/ui/EmptyState'
import ErrorState from '../../components/ui/ErrorState'
import Modal from '../../components/ui/Modal'
import PageHeader from '../../components/ui/PageHeader'
import Spinner from '../../components/ui/Spinner'
import type { Budget } from '../../types/common'
import { getApiError } from '../../utils/apiError'
import { showBudgetAlerts } from '../../utils/budgetAlerts'
import { todayIso } from '../../utils/format'
import BudgetCard from './BudgetCard'
import BudgetForm from './BudgetForm'
import { parseBudgetYear } from './budgetValidation'

const months = Array.from({ length: 12 }, (_, index) => index + 1)

function currentPeriod(): BudgetPeriod {
  const today = todayIso()
  return { year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) }
}

export default function BudgetsPage() {
  const [period, setPeriod] = useState(currentPeriod)
  const [month, setMonth] = useState(period.month)
  const [year, setYear] = useState(String(period.year))
  const [yearError, setYearError] = useState('')

  function changePeriod(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const selectedYear = parseBudgetYear(year)
    if (selectedYear === null) {
      setYearError('Nhập năm từ 1 đến 9999.')
      return
    }
    setYearError('')
    setPeriod({ month, year: selectedYear })
  }

  return (
    <>
      <PageHeader title="Ngân sách" description="Đặt hạn mức chi tiêu và theo dõi theo từng tháng." />
      <form
        aria-label="Chọn kỳ ngân sách"
        noValidate
        onSubmit={changePeriod}
        className="mb-5 grid grid-cols-2 items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex"
      >
        <FormField label="Tháng" htmlFor="budget-month">
          <select id="budget-month" className={inputClass} value={month} onChange={(event) => setMonth(Number(event.target.value))}>
            {months.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </FormField>
        <FormField label="Năm" htmlFor="budget-year" error={yearError}>
          <input
            id="budget-year"
            className={`${inputClass} sm:w-28`}
            inputMode="numeric"
            required
            value={year}
            aria-invalid={Boolean(yearError)}
            onChange={(event) => {
              setYear(event.target.value)
              setYearError('')
            }}
          />
        </FormField>
        <Button type="submit" variant="secondary" className="col-span-2 sm:mt-6">Xem ngân sách</Button>
      </form>
      <BudgetMonth key={`${period.year}-${period.month}`} {...period} />
    </>
  )
}

type ListState = { status: 'loading' } | { status: 'ready'; budgets: Budget[] } | { status: 'error'; message: string }
type BudgetAction = { type: 'create' | 'copy' } | { type: 'edit' | 'delete'; budget: Budget }

function BudgetMonth({ month, year }: BudgetPeriod) {
  const [list, setList] = useState<ListState>({ status: 'loading' })
  const [listAttempt, setListAttempt] = useState(0)
  const [action, setAction] = useState<BudgetAction | null>(null)
  const [working, setWorking] = useState(false)
  const [copyError, setCopyError] = useState('')
  const previousMonth = month === 1 ? 12 : month - 1
  const previousYear = month === 1 ? year - 1 : year

  useEffect(() => {
    let active = true
    void budgetApi.list(month, year).then(
      (budgets) => { if (active) setList({ status: 'ready', budgets }) },
      (error: unknown) => { if (active) setList({ status: 'error', message: getApiError(error).message }) },
    )
    return () => { active = false }
  }, [month, year, listAttempt])

  function reload() {
    setList({ status: 'loading' })
    setListAttempt((attempt) => attempt + 1)
  }

  function saved() {
    setAction(null)
    reload()
  }

  function close() {
    if (!working) setAction(null)
  }

  async function deleteBudget(id: number) {
    if (working) return
    setWorking(true)
    try {
      await budgetApi.delete(id)
      toast.success('Đã xóa ngân sách')
      saved()
    } catch (error) {
      const apiError = getApiError(error)
      toast.error(apiError.message)
      // Một ngân sách có thể đã bị xóa ở tab khác.
      if (apiError.status === 404) saved()
      else setAction(null)
    } finally {
      setWorking(false)
    }
  }

  async function copyBudgets() {
    if (working) return
    setWorking(true)
    setCopyError('')
    try {
      const { budgets, alerts } = await budgetApi.copy({ month, year })
      showBudgetAlerts(alerts)
      if (budgets.length === 0) {
        toast.info('Không có ngân sách mới để sao chép')
        setAction(null)
      } else {
        toast.success(`Đã sao chép ${budgets.length} ngân sách`)
        saved()
      }
    } catch (error) {
      const message = getApiError(error).message
      setCopyError(message)
      toast.error(message)
    } finally {
      setWorking(false)
    }
  }

  return (
    <section aria-labelledby="budget-period-heading">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="budget-period-heading" className="font-semibold">Tháng {month}/{year}</h2>
        <div className="flex flex-wrap gap-2">
          {previousYear > 0 && (
            <Button variant="secondary" onClick={() => {
              setCopyError('')
              setAction({ type: 'copy' })
            }}>Sao chép tháng trước</Button>
          )}
          <Button onClick={() => setAction({ type: 'create' })}>
            <Plus size={16} aria-hidden />
            Tạo ngân sách
          </Button>
        </div>
      </div>
      {list.status === 'loading' && <Spinner />}
      {list.status === 'error' && <ErrorState message={`Không tải được ngân sách. ${list.message}`} onRetry={reload} />}
      {list.status === 'ready' && (
        list.budgets.length === 0
          ? <EmptyState message="Tháng này chưa có ngân sách." />
          : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {list.budgets.map((budget) => (
                <div key={budget.id} className={budget.category ? undefined : 'col-span-full'}>
                  <BudgetCard
                    budget={budget}
                    onEdit={() => setAction({ type: 'edit', budget })}
                    onDelete={() => setAction({ type: 'delete', budget })}
                  />
                </div>
              ))}
            </div>
      )}
      {(action?.type === 'create' || action?.type === 'edit') && (
        <BudgetForm
          period={{ month, year }}
          budget={action.type === 'edit' ? action.budget : undefined}
          onClose={close}
          onSaved={saved}
        />
      )}
      {action?.type === 'delete' && (
        <ConfirmDialog
          title="Xóa ngân sách"
          message={`Bạn muốn xóa ${action.budget.category?.name ?? 'ngân sách tổng'} của tháng ${month}/${year}?`}
          confirmLabel="Xóa ngân sách"
          loading={working}
          onClose={close}
          onConfirm={() => { void deleteBudget(action.budget.id) }}
        />
      )}
      {action?.type === 'copy' && (
        <Modal title="Sao chép tháng trước" onClose={close}>
          <p className="text-sm text-slate-700">
            Sao chép từ tháng {previousMonth}/{previousYear} sang tháng {month}/{year}.
            Các ngân sách đã có trong tháng đích và danh mục đã ẩn sẽ được bỏ qua.
          </p>
          {copyError && <p role="alert" className="mt-3 text-sm text-expense">{copyError}</p>}
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Button variant="secondary" disabled={working} onClick={close}>Hủy</Button>
            <Button loading={working} onClick={() => { void copyBudgets() }}>Sao chép</Button>
          </div>
        </Modal>
      )}
    </section>
  )
}

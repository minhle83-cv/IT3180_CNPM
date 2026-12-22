import { useCallback, useEffect, useState } from 'react'
import { goalApi } from '../../api/goalApi'
import EmptyState from '../../components/ui/EmptyState'
import ErrorState from '../../components/ui/ErrorState'
import Modal from '../../components/ui/Modal'
import Spinner from '../../components/ui/Spinner'
import type { Goal } from '../../types/common'
import type { Deposit } from '../../types/goal'
import { getApiError } from '../../utils/apiError'
import { formatDate, formatMoney } from '../../utils/format'

export default function DepositHistoryModal({ goal, onClose }: { goal: Goal; onClose: () => void }) {
  const [deposits, setDeposits] = useState<Deposit[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(
    () =>
      goalApi
        .get(goal.id)
        .then((data) => {
          setDeposits(data.deposits)
          setError(null)
        })
        .catch((e: unknown) => setError(getApiError(e).message)),
    [goal.id],
  )

  useEffect(() => {
    void load()
  }, [load])

  return (
    <Modal title="Lịch sử nạp tiền" onClose={onClose}>
      <p className="mb-3 text-sm wrap-anywhere text-slate-600">{goal.name}</p>
      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : deposits === null ? (
        <Spinner />
      ) : deposits.length === 0 ? (
        <EmptyState message="Chưa có lần nạp nào." />
      ) : (
        <ul className="max-h-80 divide-y divide-slate-200 overflow-y-auto text-sm">
          {deposits.map((deposit) => (
            <li key={deposit.id} className="flex justify-between gap-3 py-2">
              <span>{formatDate(deposit.depositDate)}</span>
              <span className="font-medium text-income">+{formatMoney(deposit.amount)}</span>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}

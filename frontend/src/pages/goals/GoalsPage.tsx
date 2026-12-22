import { PartyPopper, Plus } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { goalApi } from '../../api/goalApi'
import Button from '../../components/ui/Button'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import EmptyState from '../../components/ui/EmptyState'
import ErrorState from '../../components/ui/ErrorState'
import Modal from '../../components/ui/Modal'
import PageHeader from '../../components/ui/PageHeader'
import Spinner from '../../components/ui/Spinner'
import { useNotificationStore } from '../../store/notificationStore'
import type { Goal } from '../../types/common'
import type { DepositResult } from '../../types/goal'
import { getApiError } from '../../utils/apiError'
import { formatMoney } from '../../utils/format'
import DepositHistoryModal from './DepositHistoryModal'
import DepositModal from './DepositModal'
import GoalCard from './GoalCard'
import GoalFormModal from './GoalFormModal'

/** Mỗi lúc chỉ mở một hộp thoại. */
type Dialog =
  | { kind: 'create' }
  | { kind: 'edit' | 'deposit' | 'history' | 'delete' | 'congrats'; goal: Goal }
  | null

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [dialog, setDialog] = useState<Dialog>(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(
    () =>
      goalApi
        .list()
        .then((data) => {
          setGoals(data)
          setError(null)
        })
        .catch((e: unknown) => setError(getApiError(e).message)),
    [],
  )

  useEffect(() => {
    void load()
  }, [load])

  const close = () => setDialog(null)

  function congratulate(goal: Goal) {
    setDialog({ kind: 'congrats', goal })
    // Backend vừa tạo thông báo hoàn thành nên số trên chuông thay đổi
    void useNotificationStore.getState().refresh()
  }

  function handleSaved(saved: Goal, previous: Goal | null) {
    void load()
    if (previous && previous.status !== 'COMPLETED' && saved.status === 'COMPLETED') {
      congratulate(saved)
      return
    }
    close()
    toast.success(previous ? 'Đã lưu mục tiêu' : 'Đã thêm mục tiêu')
  }

  function handleDeposited({ goal, justCompleted }: DepositResult) {
    void load()
    if (justCompleted) {
      congratulate(goal)
      return
    }
    close()
    toast.success(`Đã nạp tiền. Còn thiếu ${formatMoney(goal.remaining)}`)
  }

  async function handleDelete(goal: Goal) {
    setDeleting(true)
    try {
      await goalApi.remove(goal.id)
      toast.success('Đã xóa mục tiêu')
      close()
      void load()
    } catch (e) {
      toast.error(getApiError(e).message)
    } finally {
      setDeleting(false)
    }
  }

  const addButton = (
    <Button onClick={() => setDialog({ kind: 'create' })}>
      <Plus size={16} aria-hidden />
      Thêm mục tiêu
    </Button>
  )

  return (
    <section>
      <PageHeader title="Mục tiêu tiết kiệm" description="Theo dõi từng khoản để dành cho những dự định của bạn." actions={addButton} />

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : goals === null ? (
        <Spinner />
      ) : goals.length === 0 ? (
        <EmptyState message="Bạn chưa có mục tiêu nào. Hãy đặt mục tiêu đầu tiên để bắt đầu tiết kiệm." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {goals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              onDeposit={() => setDialog({ kind: 'deposit', goal })}
              onHistory={() => setDialog({ kind: 'history', goal })}
              onEdit={() => setDialog({ kind: 'edit', goal })}
              onDelete={() => setDialog({ kind: 'delete', goal })}
            />
          ))}
        </div>
      )}

      {dialog?.kind === 'create' && (
        <GoalFormModal initial={null} onSaved={(goal) => handleSaved(goal, null)} onClose={close} />
      )}
      {dialog?.kind === 'edit' && (
        <GoalFormModal initial={dialog.goal} onSaved={(goal) => handleSaved(goal, dialog.goal)} onClose={close} />
      )}
      {dialog?.kind === 'deposit' && (
        <DepositModal goal={dialog.goal} onDeposited={handleDeposited} onClose={close} />
      )}
      {dialog?.kind === 'history' && <DepositHistoryModal goal={dialog.goal} onClose={close} />}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title="Xóa mục tiêu"
          message={`Xóa "${dialog.goal.name}" và toàn bộ lịch sử nạp? Không thể khôi phục.`}
          confirmLabel="Xóa"
          loading={deleting}
          onConfirm={() => handleDelete(dialog.goal)}
          onClose={close}
        />
      )}
      {dialog?.kind === 'congrats' && (
        <Modal title="Chúc mừng bạn!" onClose={close}>
          <div className="flex flex-col items-center gap-3 text-center">
            <PartyPopper size={48} className="text-brand" aria-hidden />
            <p className="wrap-anywhere">
              Bạn đã hoàn thành mục tiêu <strong>{dialog.goal.name}</strong> với{' '}
              <strong>{formatMoney(dialog.goal.currentAmount)}</strong>.
            </p>
            <Button onClick={close}>Tuyệt vời</Button>
          </div>
        </Modal>
      )}
    </section>
  )
}

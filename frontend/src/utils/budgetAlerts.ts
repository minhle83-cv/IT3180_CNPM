import { toast } from 'sonner'
import { useNotificationStore } from '../store/notificationStore'
import type { BudgetAlert } from '../types/common'

/** Gọi với "alerts" trong phản hồi của API giao dịch và ngân sách. */
export function showBudgetAlerts(alerts: BudgetAlert[]) {
  if (alerts.length === 0) return
  for (const alert of alerts) {
    if (alert.level === 'OVER') toast.error(alert.message)
    else toast.warning(alert.message)
  }
  void useNotificationStore.getState().refresh()
}

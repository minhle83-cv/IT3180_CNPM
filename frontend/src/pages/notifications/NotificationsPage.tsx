import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { notificationApi } from '../../api/notificationApi'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import ErrorState from '../../components/ui/ErrorState'
import PageHeader from '../../components/ui/PageHeader'
import Pagination from '../../components/ui/Pagination'
import Spinner from '../../components/ui/Spinner'
import { useNotificationStore } from '../../store/notificationStore'
import type { Notification, NotificationType, Page } from '../../types/common'
import { getApiError } from '../../utils/apiError'
import { formatDateTime } from '../../utils/format'

const PAGE_SIZE = 20

const typeLabels: Record<NotificationType, string> = {
  BUDGET_NEAR: 'Gần chạm hạn mức',
  BUDGET_OVER: 'Vượt hạn mức',
  GOAL_COMPLETED: 'Hoàn thành mục tiêu',
}

type ListState = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; page: Page<Notification> }
type ReadAction = number | 'all'

export default function NotificationsPage() {
  const [query, setQuery] = useState({ unreadOnly: false, page: 0 })
  const [list, setList] = useState<ListState>({ status: 'loading' })
  const [pending, setPending] = useState<ReadAction | null>(null)
  const writing = useRef(false)
  const markRead = useNotificationStore((state) => state.markRead)
  const markAllRead = useNotificationStore((state) => state.markAllRead)
  const { unreadOnly, page } = query

  useEffect(() => {
    let active = true
    void notificationApi.list({ ...query, size: PAGE_SIZE }).then(
      (result) => {
        if (!active) return
        const lastPage = Math.max(0, result.totalPages - 1)
        if (query.page > lastPage) {
          // Khi mục cuối của trang biến mất khỏi bộ lọc chưa đọc, quay về trang còn dữ liệu.
          setQuery({ ...query, page: lastPage })
          return
        }
        setList({ status: 'ready', page: result })
      },
      (error: unknown) => {
        if (active) setList({ status: 'error', message: getApiError(error).message })
      },
    )
    return () => { active = false }
  }, [query])

  function load(nextPage: number, nextUnreadOnly = unreadOnly) {
    setList({ status: 'loading' })
    setQuery({ unreadOnly: nextUnreadOnly, page: nextPage })
  }

  async function read(action: ReadAction) {
    if (writing.current) return
    writing.current = true
    setPending(action)
    try {
      if (action === 'all') {
        const { updated } = await markAllRead()
        toast.success(updated > 0 ? 'Đã đánh dấu tất cả là đã đọc' : 'Tất cả thông báo đã được đọc')
      } else {
        await markRead(action)
      }
      load(action === 'all' && unreadOnly ? 0 : page)
    } catch (error) {
      const apiError = getApiError(error)
      toast.error(apiError.message)
      if (apiError.status === 404) load(page)
    } finally {
      writing.current = false
      setPending(null)
    }
  }

  return (
    <>
      <PageHeader
        title="Thông báo" description="Cảnh báo ngân sách và tin về mục tiêu tiết kiệm."
        actions={(
          <Button
            variant="secondary"
            loading={pending === 'all'}
            disabled={pending !== null || list.status !== 'ready' || list.page.totalItems === 0}
            onClick={() => { void read('all') }}
          >
            Đánh dấu tất cả là đã đọc
          </Button>
        )}
      />
      <div role="group" aria-label="Lọc thông báo" className="mb-4 flex flex-wrap gap-2">
        <Button
          variant={unreadOnly ? 'secondary' : 'primary'}
          aria-pressed={!unreadOnly}
          disabled={pending !== null}
          onClick={() => { if (unreadOnly) load(0, false) }}
        >
          Tất cả
        </Button>
        <Button
          variant={unreadOnly ? 'primary' : 'secondary'}
          aria-pressed={unreadOnly}
          disabled={pending !== null}
          onClick={() => { if (!unreadOnly) load(0, true) }}
        >
          Chưa đọc
        </Button>
      </div>
      {list.status === 'loading' && <Spinner />}
      {list.status === 'error' && <ErrorState message={`Không tải được thông báo. ${list.message}`} onRetry={() => load(page)} />}
      {list.status === 'ready' && (
        list.page.items.length === 0
          ? <EmptyState message={unreadOnly ? 'Bạn không có thông báo chưa đọc.' : 'Bạn chưa có thông báo.'} />
          : (
            <>
              <ul aria-label="Danh sách thông báo" className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
                {list.page.items.map((item) => (
                  <li key={item.id} className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between ${item.read ? '' : 'bg-teal-50/50'}`}>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                        <span className="font-medium">{typeLabels[item.type]}</span>
                        <time dateTime={item.createdAt}>{formatDateTime(item.createdAt)}</time>
                        <span className={item.read ? '' : 'font-semibold text-brand-dark'}>
                          {item.read ? 'Đã đọc' : 'Chưa đọc'}
                        </span>
                      </div>
                      <p id={`notification-${item.id}`} className="wrap-anywhere text-sm text-slate-900">{item.message}</p>
                    </div>
                    {!item.read && (
                      <Button
                        variant="secondary"
                        className="self-start sm:self-center"
                        aria-describedby={`notification-${item.id}`}
                        loading={pending === item.id}
                        disabled={pending !== null}
                        onClick={() => { void read(item.id) }}
                      >
                        Đánh dấu đã đọc
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
              <fieldset disabled={pending !== null}>
                <Pagination page={page} totalPages={list.page.totalPages} onChange={load} />
              </fieldset>
            </>
          )
      )}
    </>
  )
}

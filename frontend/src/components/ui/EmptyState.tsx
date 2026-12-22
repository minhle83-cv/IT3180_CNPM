import { Inbox } from 'lucide-react'
import type { ReactNode } from 'react'

export default function EmptyState({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
      <span className="flex size-12 items-center justify-center rounded-full bg-brand-soft text-brand">
        <Inbox size={22} aria-hidden />
      </span>
      <p>{message}</p>
      {action}
    </div>
  )
}

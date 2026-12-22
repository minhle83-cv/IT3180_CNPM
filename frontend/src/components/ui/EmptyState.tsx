import type { ReactNode } from 'react'

export default function EmptyState({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-600">
      <p>{message}</p>
      {action}
    </div>
  )
}

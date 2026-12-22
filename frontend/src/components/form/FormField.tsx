import type { ReactNode } from 'react'

export const inputClass =
  'min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand focus:outline-2 focus:outline-brand/30'

type Props = { label: string; htmlFor: string; error?: string; hint?: string; children: ReactNode }

/** Nhãn, ô nhập và lỗi của trường. Lấy error từ getApiError(e).errors[tênTrường]. */
export default function FormField({ label, htmlFor, error, hint, children }: Props) {
  return (
    <div className="space-y-1">
      <label htmlFor={htmlFor} className="block text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-slate-500">{hint}</p>}
      {error && (
        <p role="alert" className="text-xs text-expense">
          {error}
        </p>
      )}
    </div>
  )
}

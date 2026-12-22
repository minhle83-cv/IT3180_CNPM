import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'

type Props = { title: string; onClose: () => void; children: ReactNode }

/** Hiện khi được render: {open && <Modal ...>}. Thẻ dialog lo sẵn phím Esc và giữ focus. */
export default function Modal({ title, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-xl p-5 shadow-xl backdrop:bg-slate-900/40"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-lg p-1 hover:bg-slate-100">
          <X size={20} aria-hidden />
        </button>
      </div>
      {children}
    </dialog>
  )
}

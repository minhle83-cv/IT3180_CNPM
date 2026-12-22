import Button from './Button'

/** page bắt đầu từ 0, giống API. */
export default function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number
  totalPages: number
  onChange: (page: number) => void
}) {
  if (totalPages <= 1) return null
  return (
    <nav aria-label="Phân trang" className="mt-4 flex items-center justify-center gap-3 text-sm">
      <Button variant="secondary" disabled={page === 0} onClick={() => onChange(page - 1)}>
        Trước
      </Button>
      <span>
        Trang {page + 1}/{totalPages}
      </span>
      <Button variant="secondary" disabled={page >= totalPages - 1} onClick={() => onChange(page + 1)}>
        Sau
      </Button>
    </nav>
  )
}

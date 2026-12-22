export default function Spinner() {
  return (
    <div role="status" className="flex justify-center p-8">
      <span className="size-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand" />
      <span className="sr-only">Đang tải</span>
    </div>
  )
}

/** Trang tạm. Người phụ trách thay toàn bộ nội dung file trang; xong hết thì xóa component này. */
export default function ComingSoon({ title, owner }: { title: string; owner: string }) {
  return (
    <section>
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-slate-600">Trang đang được xây dựng ({owner}).</p>
    </section>
  )
}

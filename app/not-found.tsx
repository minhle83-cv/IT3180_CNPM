import Link from "next/link";
import { Empty } from "@/components/ui";
export default function NotFound() {
  return (
    <main className="status-page">
      <span className="eyebrow">LỖI 404</span>
      <Empty
        title="Không tìm thấy trang"
        description="Đường dẫn có thể đã thay đổi."
        action={
          <Link href="/" className="btn primary">
            Về trang chủ
          </Link>
        }
      />
    </main>
  );
}

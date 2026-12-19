"use client";
import { Empty } from "@/components/ui";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="status-page">
      <span className="eyebrow">LỖI 500</span>
      <Empty
        title="Đã xảy ra lỗi"
        description="Thử tải lại để tiếp tục."
        action={
          <button className="btn primary" onClick={reset}>
            Tải lại
          </button>
        }
      />
    </main>
  );
}

"use client";
import "./globals.css";
export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="vi">
      <body>
        <main className="status-page">
          <span className="eyebrow">LỖI 500</span>
          <div className="empty">
            <strong>FinTrack gặp sự cố</strong>
            <p>Bạn có thể thử tải lại ứng dụng.</p>
            <button className="btn primary" onClick={reset}>
              Tải lại
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}

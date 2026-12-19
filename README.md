# FinTrack

FinTrack là ứng dụng thu chi cá nhân bằng tiếng Việt. Người dùng quản lý giao dịch, ngân sách, mục tiêu tiết kiệm và xuất báo cáo VND. Quản trị viên theo dõi hoạt động hệ thống và quản lý tài khoản, danh mục dùng chung.

## Cài đặt

Yêu cầu Node.js 22 trở lên và npm. Mở terminal trong thư mục dự án.

1. Chạy `npm ci`.
2. Sao chép `.env.example` thành `.env` bằng `Copy-Item .env.example .env` trên PowerShell hoặc `cp .env.example .env` trên macOS/Linux.
3. Chạy `npm run db:setup` để tạo SQLite và áp dụng migration.
4. Chạy `npm run db:seed` để tạo bộ dữ liệu demo.
5. Chạy `npm run dev` và mở [FinTrack tại localhost](http://localhost:3000).

Đặt `JWT_SECRET` riêng cho môi trường triển khai. Đặt `COOKIE_SECURE=true` khi chạy qua HTTPS. `DEMO_LOGIN_ENABLED=true` bật hai nút đăng nhập nhanh. Seed đặt lại giao dịch, ngân sách, mục tiêu và thông báo của các tài khoản mẫu.

| Vai trò | Email | Mật khẩu |
| --- | --- | --- |
| Người dùng | demo@fintrack.local | Demo@12345 |
| Quản trị | admin@fintrack.local | Admin@12345 |

## Lệnh kiểm tra

| Lệnh | Mục đích |
| --- | --- |
| `npm run lint` | Kiểm tra ESLint |
| `npm run typecheck` | Kiểm tra TypeScript strict |
| `npm test` | Chạy Vitest |
| `npm run build` | Tạo bản production |
| `npm start` | Chạy bản production |
| `npm run screenshots` | Khởi động ứng dụng, đăng nhập và chụp ảnh |

Script dùng bản production nếu đã build, hoặc tự chạy bản development. Trên Windows, script ưu tiên Edge hoặc Chrome đã cài. Có thể cài Chromium bằng `npx playwright install chromium` hoặc đặt `PLAYWRIGHT_EXECUTABLE_PATH` trỏ tới trình duyệt tương thích. Ảnh desktop 1440 × 900 và mobile 390 × 844 nằm trong `docs/screenshots`. Đặt `FINTRACK_SCREENSHOT_FULL_PAGE=true` để chụp toàn bộ chiều dài trang. Script dùng cổng 3417, có thể đổi qua `FINTRACK_SCREENSHOT_PORT`.

## Cấu trúc

- `app/` chứa các trang Next.js App Router và Route Handler REST.
- `components/` chứa layout, biểu mẫu, bảng và biểu đồ.
- `lib/` chứa kiểm tra phiên, Zod, truy vấn Prisma và logic tài chính.
- `prisma/` chứa schema, migration và bộ tạo dữ liệu mẫu theo ngày hiện tại.
- `scripts/` và `tests/` chứa tự động hóa ảnh chụp và unit test.

## Sơ đồ CSDL

```mermaid
erDiagram
  User ||--o{ Transaction : "ghi nhận"
  Category ||--o{ Transaction : "phân loại"
  User ||--o{ Budget : "đặt hạn mức"
  Category o|--o{ Budget : "áp dụng cho"
  User ||--o{ SavingGoal : "theo dõi"
  SavingGoal ||--o{ GoalContribution : "có thay đổi"
  User ||--o{ GoalContribution : "đóng góp"
  User ||--o{ Notification : "nhận"
```

SQLite dùng chỉ mục duy nhất có điều kiện cho ngân sách tổng vì `categoryId` có thể là null. `dedupeKey` duy nhất theo người dùng để mỗi ngưỡng ngân sách chỉ báo một lần trong tháng.

## API

Tất cả đường dẫn có tiền tố `/api`. Phản hồi JSON có dạng `{ data }` hoặc `{ error: { code, message } }`. Endpoint xuất báo cáo trả về tệp CSV UTF-8 có BOM.

| Phương thức | Đường dẫn | Chức năng |
| --- | --- | --- |
| POST | /auth/register, /auth/login, /auth/demo, /auth/logout | Đăng ký và quản lý phiên |
| GET, PATCH | /me | Hồ sơ cá nhân |
| PATCH | /me/password | Đổi mật khẩu |
| GET | /categories | Danh mục đang hoạt động |
| GET, POST | /transactions | Danh sách có bộ lọc, tạo giao dịch |
| GET, PATCH, DELETE | /transactions/:id | Xem, sửa, xóa giao dịch |
| GET, POST | /budgets | Ngân sách theo tháng, tạo hạn mức |
| PATCH, DELETE | /budgets/:id | Sửa, xóa hạn mức |
| POST | /budgets/copy | Sao chép hạn mức còn thiếu từ tháng trước |
| GET, POST | /goals | Danh sách, tạo mục tiêu |
| GET, PATCH, DELETE | /goals/:id | Xem, sửa, xóa mục tiêu |
| POST | /goals/:id/contributions | Nạp hoặc rút tiền |
| GET | /notifications | Hộp thông báo và số chưa đọc |
| PATCH | /notifications/:id, /notifications/read-all | Đánh dấu đã đọc |
| GET | /dashboard | Tổng quan tài chính cá nhân |
| GET | /reports, /reports/csv | Thống kê và xuất báo cáo |
| GET | /admin/overview | Thống kê hệ thống |
| GET | /admin/users | Danh sách tài khoản |
| PATCH, DELETE | /admin/users/:id | Đổi vai trò, khóa, mở khóa, xóa |
| PATCH | /admin/users/:id/password | Đặt lại mật khẩu |
| GET, POST | /admin/categories | Danh sách, tạo danh mục |
| PATCH, DELETE | /admin/categories/:id | Sửa, đổi trạng thái, xóa hoặc vô hiệu hóa |

Xem [DEMO.md](DEMO.md) để quay video giới thiệu.

Xem [đề bài gốc](docs/DE-BAI.md) để đối chiếu yêu cầu của đồ án.

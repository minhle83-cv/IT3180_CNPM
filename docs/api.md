# Hợp đồng API

Frontend và backend cùng code theo file này. Đổi API thì sửa file này trong cùng PR.

## 1. Quy ước chung

- Tiền tố `/api`. JSON, tên trường `camelCase`. Header `Authorization: Bearer <token>` cho mọi API trừ `/api/auth/**`.
- Ngày: `yyyy-MM-dd`. Thời điểm: ISO-8601 UTC. Tiền: số nguyên VND.
- Thành công: 200, tạo mới: 201, thân là `{ "data": ... }`. Xóa thành công: 204, không có thân.
- Danh sách phân trang: `page` bắt đầu từ 0, `size` mặc định 20, tối đa 100.

```json
{ "data": { "items": [], "page": 0, "size": 20, "totalItems": 0, "totalPages": 0 } }
```

- Lỗi: `{ "code": "...", "message": "...", "errors": { "tênTrường": "..." } }`. `errors` chỉ khác rỗng khi 400.

Lỗi có thể xảy ra ở **mọi** API cần đăng nhập, không nhắc lại bên dưới: 401 `UNAUTHENTICATED`, 401 `TOKEN_INVALID`, 403 `ACCOUNT_LOCKED`, 400 `VALIDATION_ERROR`, 404 `NOT_FOUND` (không tồn tại hoặc của người khác).

Giá trị liệt kê:

| Tên | Giá trị |
| --- | --- |
| Role | `USER`, `ADMIN` |
| UserStatus | `ACTIVE`, `LOCKED`, `DELETED` |
| TxnType | `INCOME`, `EXPENSE` |
| AlertLevel | `NORMAL`, `NEAR`, `OVER` |
| GoalStatus | `IN_PROGRESS`, `COMPLETED`, `OVERDUE` |
| NotificationType | `BUDGET_NEAR`, `BUDGET_OVER`, `GOAL_COMPLETED` |
| GroupBy | `DAY`, `MONTH` |

## 2. Kiểu dùng chung

```ts
type User = { id: number; email: string; fullName: string; role: Role; alertThreshold: number; createdAt: string }
type CategoryRef = { id: number; name: string; icon: string }
type Category = CategoryRef & { type: TxnType; system: boolean; hidden: boolean; protected: boolean }
type Transaction = { id: number; type: TxnType; amount: number; txnDate: string; note: string | null; category: CategoryRef }
type BudgetAlert = { budgetId: number; level: 'NEAR' | 'OVER'; categoryName: string | null; spent: number; limitAmount: number; message: string }
type Budget = { id: number; month: number; year: number; category: CategoryRef | null; limitAmount: number; spent: number; remaining: number; percent: number; level: AlertLevel }
type Goal = { id: number; name: string; targetAmount: number; currentAmount: number; remaining: number; percent: number; deadline: string; status: GoalStatus; monthlySuggestion: number }
type Notification = { id: number; type: NotificationType; message: string; read: boolean; createdAt: string }
```

`category: null` và `categoryName: null` nghĩa là ngân sách tổng. `remaining` của ngân sách âm khi đã vượt; của mục tiêu tối thiểu là 0. `percent` là số nguyên làm tròn xuống, có thể lớn hơn 100. `monthlySuggestion` bằng 0 khi mục tiêu đã hoàn thành.

## 3. Xác thực: `/api/auth` (UC01–UC03, công khai)

| Phương thức | Đường dẫn | Body | Trả về | Lỗi riêng |
| --- | --- | --- | --- | --- |
| POST | `/auth/register` | `email, password, fullName` | 201 `{ token, role, user }` | 409 `EMAIL_EXISTS` |
| POST | `/auth/login` | `email, password` | 200 `{ token, role, user }` | 401 `BAD_CREDENTIALS`, 403 `LOGIN_TEMP_LOCKED`, 403 `ACCOUNT_LOCKED` |
| POST | `/auth/forgot-password` | `email` | 200 `{ message }`, luôn giống nhau | — |
| POST | `/auth/reset-password` | `token, newPassword` | 200 `{ message }` | 409 `RESET_TOKEN_INVALID` (sai, hết hạn hoặc đã dùng) |

Link trong thư: `{APP_BASE_URL}/reset-password?token=...`. `fullName` 2–100 ký tự, `email` tối đa 150. Đăng xuất không có API: frontend xóa token.

## 4. Hồ sơ: `/api/me` (UC04)

| Phương thức | Đường dẫn | Body | Trả về | Lỗi riêng |
| --- | --- | --- | --- | --- |
| GET | `/me` | — | `User` | — |
| PUT | `/me` | `fullName, alertThreshold` (1–99) | `User` | — |
| PUT | `/me/password` | `currentPassword, newPassword` | `{ token }`, token mới | 409 `WRONG_PASSWORD` |

## 5. Danh mục cá nhân: `/api/categories` (UC06)

| Phương thức | Đường dẫn | Tham số hoặc body | Trả về | Lỗi riêng |
| --- | --- | --- | --- | --- |
| GET | `/categories` | `type?`, `includeHidden?=false` | `Category[]`: hệ thống và của mình | — |
| POST | `/categories` | `name` (1–50), `type`, `icon` | 201 `Category` | 409 `CATEGORY_EXISTS` |
| PUT | `/categories/{id}` | `name, icon, hidden` | `Category` | 409 `CATEGORY_EXISTS` |
| DELETE | `/categories/{id}` | — | 204, chỉ ẩn | — |

Sửa hoặc ẩn danh mục hệ thống qua API này → 404. Đặt `hidden: false` để hiện lại. `includeHidden` chỉ trả thêm danh mục đã ẩn **của mình**.

## 6. Giao dịch: `/api/transactions` (UC05)

| Phương thức | Đường dẫn | Tham số hoặc body | Trả về | Lỗi riêng |
| --- | --- | --- | --- | --- |
| GET | `/transactions` | xem dưới | trang `Transaction` kèm tổng | — |
| GET | `/transactions/{id}` | — | `Transaction` | — |
| POST | `/transactions` | `type, amount, categoryId, txnDate, note?` | 201 `{ transaction, alerts: BudgetAlert[] }` | 409 `CATEGORY_TYPE_MISMATCH`, 409 `CATEGORY_HIDDEN` |
| PUT | `/transactions/{id}` | như POST | `{ transaction, alerts }` | như POST |
| DELETE | `/transactions/{id}` | — | 204 | — |

- `note` tối đa 255 ký tự. `categoryId` không tồn tại hoặc của người khác → 404.
- Bộ lọc GET: `month` (1–12), `year` (mặc định năm nay), hoặc `from`, `to`; thêm `type`, `categoryId`, `q` (tìm trong ghi chú, không phân biệt dấu), `page`, `size`. Gửi cả `month` lẫn `from`/`to`, hoặc `from > to` → 400.
- Sắp xếp `txnDate` giảm dần, rồi `id` giảm dần.
- GET danh sách có thêm `totalIncome`, `totalExpense` của **toàn bộ** kết quả lọc, không chỉ trang hiện tại.

```json
{
  "data": {
    "transaction": { "id": 12, "type": "EXPENSE", "amount": 250000, "txnDate": "2026-11-20", "note": "Ăn tối",
                     "category": { "id": 1, "name": "Ăn uống", "icon": "utensils" } },
    "alerts": [ { "budgetId": 3, "level": "NEAR", "categoryName": "Ăn uống", "spent": 1700000, "limitAmount": 2000000,
                  "message": "Ăn uống đã chi 85% ngân sách tháng 11/2026" } ]
  }
}
```

## 7. Ngân sách: `/api/budgets` (UC07)

| Phương thức | Đường dẫn | Tham số hoặc body | Trả về | Lỗi riêng |
| --- | --- | --- | --- | --- |
| GET | `/budgets` | `month, year` | `Budget[]`, ngân sách tổng đứng đầu | — |
| POST | `/budgets` | `month, year, categoryId` (null = tổng), `limitAmount` | 201 `{ budget, alerts }` | 409 `BUDGET_EXISTS`, `CATEGORY_TYPE_MISMATCH`, `CATEGORY_HIDDEN` |
| PUT | `/budgets/{id}` | `limitAmount` | `{ budget, alerts }` | — |
| DELETE | `/budgets/{id}` | — | 204 | — |
| POST | `/budgets/copy` | `month, year` (tháng đích) | 201 `{ budgets, alerts }` | — |

`copy` lấy ngân sách của tháng liền trước, bỏ qua mục đã có ở tháng đích và danh mục đã ẩn. Không có gì để chép → `budgets: []`.

## 8. Thông báo: `/api/notifications` (UC09)

| Phương thức | Đường dẫn | Tham số | Trả về |
| --- | --- | --- | --- |
| GET | `/notifications` | `unreadOnly?=false, page, size` | trang `Notification`, mới nhất trước |
| GET | `/notifications/unread-count` | — | `{ count }` |
| PATCH | `/notifications/{id}/read` | — | `Notification` |
| PATCH | `/notifications/read-all` | — | `{ updated }` |

## 9. Mục tiêu tiết kiệm: `/api/goals` (UC10)

| Phương thức | Đường dẫn | Body | Trả về | Lỗi riêng |
| --- | --- | --- | --- | --- |
| GET | `/goals` | — | `Goal[]` | — |
| GET | `/goals/{id}` | — | `Goal & { deposits: { id, amount, depositDate }[] }` | — |
| POST | `/goals` | `name` (1–100), `targetAmount`, `deadline` (sau hôm nay) | 201 `Goal` | — |
| PUT | `/goals/{id}` | như POST | `Goal` | — |
| DELETE | `/goals/{id}` | — | 204, xóa cả lịch sử nạp | — |
| POST | `/goals/{id}/deposits` | `amount, depositDate` | 201 `{ goal, justCompleted }` | 409 `GOAL_COMPLETED` |

Nạp vượt số còn thiếu được chấp nhận. Sửa `targetAmount` thì trạng thái được tính lại; nếu nhờ đó mà vừa hoàn thành thì cũng tạo thông báo.

## 10. Báo cáo: `/api/reports` (UC11)

Tất cả nhận `from`, `to` (bắt buộc, `from <= to`, tối đa 366 ngày).

| Phương thức | Đường dẫn | Tham số thêm | Trả về |
| --- | --- | --- | --- |
| GET | `/reports/summary` | — | `{ income, expense, balance, previous: { income, expense, balance }, incomeChangePercent, expenseChangePercent }` |
| GET | `/reports/by-category` | `type?=EXPENSE` | `{ category: CategoryRef, amount, percent }[]`, giảm dần |
| GET | `/reports/trend` | `groupBy` | `{ period, income, expense }[]`, kỳ trống trả 0 |

`period` là `yyyy-MM-dd` hoặc `yyyy-MM` theo `groupBy`. Phần trăm thay đổi là `null` khi kỳ trước bằng 0. `percent` có một chữ số thập phân.

Trang tổng quan dùng lại các API có sẵn (`reports`, `budgets`, `goals`, `transactions?size=5`), không có API riêng.

## 11. Thông minh: `/api/insights` (UC05, UC11)

| Phương thức | Đường dẫn | Tham số | Trả về |
| --- | --- | --- | --- |
| GET | `/insights/forecast` | — | `{ spent, forecast, daysPassed, daysInMonth }` của tháng này |
| GET | `/insights/comments` | `from, to` | `{ code, message }[]` |
| GET | `/insights/category-suggestion` | `type, note` | `{ category: CategoryRef \| null }` |

`code`: `EXPENSE_OVER_INCOME`, `EXPENSE_INCREASED`, `CATEGORY_DOMINANT`. Frontend chờ người dùng ngừng gõ 400ms mới gọi `category-suggestion`, và không ghi đè danh mục đã chọn tay.

## 12. Quản trị: `/api/admin` (UC12–UC15, cần `ADMIN`)

Sai vai trò → 403 `FORBIDDEN`. Không API nào trả ghi chú hay từng giao dịch của người dùng (BR09).

| Phương thức | Đường dẫn | Tham số hoặc body | Trả về | Lỗi riêng |
| --- | --- | --- | --- | --- |
| GET | `/admin/users` | `q?, status?, page, size` | trang `{ id, email, fullName, role, status, createdAt }` | — |
| GET | `/admin/users/{id}` | — | thêm `transactionCount, lastActivityDate` | — |
| PATCH | `/admin/users/{id}/status` | `status`: `ACTIVE` hoặc `LOCKED` | như dòng trên | 409 `CANNOT_MODIFY_ADMIN`, 409 `USER_DELETED` |
| DELETE | `/admin/users/{id}` | — | 204, xóa mềm | 409 `CANNOT_MODIFY_ADMIN` |
| GET | `/admin/categories` | — | `Category[]` hệ thống, kể cả đã ẩn | — |
| POST | `/admin/categories` | `name, type, icon` | 201 `Category` | 409 `CATEGORY_EXISTS` |
| PUT | `/admin/categories/{id}` | `name, icon, hidden` | `Category` | 409 `CATEGORY_EXISTS`, `CATEGORY_PROTECTED` |
| DELETE | `/admin/categories/{id}` | — | 204, chỉ ẩn | 409 `CATEGORY_PROTECTED` |
| GET | `/admin/overview` | — | `{ totalUsers, activeUsers, totalTransactions, newUsersThisMonth, transactionsThisMonth }` | — |
| GET | `/admin/reports` | `from, to, groupBy` | `{ period, newUsers, transactionCount, totalIncome, totalExpense }[]` | — |
| GET | `/admin/reports/export` | như trên | file CSV UTF-8 có BOM, `text/csv` | — |

Mặc định danh sách người dùng không gồm `DELETED`; lọc `status=DELETED` để xem. `totalUsers` không tính `DELETED`. Báo cáo: `from`, `to`, `groupBy` bắt buộc, `from <= to`, tối đa 366 ngày; `newUsers` tính cả tài khoản sau đó bị xóa. Frontend tải CSV qua Axios (`responseType: 'blob'`) vì link thường không gửi được token.

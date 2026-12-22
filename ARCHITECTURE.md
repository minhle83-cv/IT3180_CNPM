# Kiến trúc hệ thống quản lý tài chính cá nhân thông minh

Tài liệu này quy định **code nằm ở đâu, module nào được gọi module nào và mỗi quy tắc được kiểm tra ở đâu**. Người và AI agent đều code theo tài liệu này. Nếu code và tài liệu khác nhau thì đó là lỗi, phải sửa một trong hai qua PR.

| Tài liệu | Trả lời câu hỏi |
| --- | --- |
| `ARCHITECTURE.md` | Hệ thống được chia thế nào, các phần nói chuyện với nhau ra sao |
| [`docs/api.md`](docs/api.md) | Từng endpoint nhận gì, trả gì, lỗi gì |
| [`V1__init.sql`](backend/src/main/resources/db/migration/V1__init.sql) | Bảng, cột, khóa, index. Nguồn sự thật về CSDL |
| [`.env.example`](.env.example) | Các biến cấu hình |
| [`AGENTS.md`](AGENTS.md) | Luật làm việc: nhánh, PR, việc cấm |

**Đọc nhanh để làm một module:** mục 4 (module của bạn được gọi ai), mục 5 (cách viết từng tầng), mục 9 (quy tắc nghiệp vụ), rồi phần tương ứng trong `docs/api.md`.

## 1. Phạm vi

4 tác nhân: Khách, Người dùng, Quản trị viên, Hệ thống (tự động). 15 use case:

| Mã | Use case | Module backend | Trang frontend |
| --- | --- | --- | --- |
| UC01 | Đăng ký | auth | `/register` |
| UC02 | Đăng nhập, đăng xuất | auth | `/login` |
| UC03 | Quên mật khẩu | auth | `/forgot-password`, `/reset-password` |
| UC04 | Quản lý thông tin cá nhân | user | `/profile` |
| UC05 | Quản lý giao dịch | transaction | `/transactions` |
| UC06 | Quản lý danh mục cá nhân | category | `/categories` |
| UC07 | Quản lý ngân sách | budget | `/budgets` |
| UC08 | Kiểm tra và cảnh báo ngân sách | budget | toast ở mọi trang |
| UC09 | Xem thông báo | notification | `/notifications` |
| UC10 | Quản lý mục tiêu tiết kiệm | saving | `/goals` |
| UC11 | Báo cáo thống kê cá nhân | report, insight | `/dashboard`, `/reports` |
| UC12 | Quản lý người dùng | admin | `/admin/users` |
| UC13 | Quản lý danh mục hệ thống | admin | `/admin/categories` |
| UC14 | Xem tổng quan hệ thống | admin | `/admin` |
| UC15 | Báo cáo hệ thống, xuất CSV | admin | `/admin/reports` |

**Ngoài phạm vi:** rút tiền khỏi mục tiêu, giao dịch định kỳ, nhiều loại tiền, liên kết ngân hàng, thông báo đẩy theo thời gian thực. Phần "thông minh" dùng quy tắc và thống kê, không gọi dịch vụ AI.

## 2. Công nghệ

| Phần | Công nghệ | Phiên bản |
| --- | --- | --- |
| Backend | Java, Spring Boot (Web MVC, Security, Data JPA, Validation, Mail) | 21, 4.2.1 |
| Build | Maven Wrapper (`./mvnw`) | theo wrapper |
| CSDL | MySQL, Flyway | 8.4 LTS, theo Spring Boot |
| JWT | `spring-security-oauth2-jose` (Nimbus) | theo Spring Boot |
| Tài liệu API | springdoc-openapi | 3.3.0 |
| Frontend | React, TypeScript strict, Vite | 19, 7, 8 |
| Thư viện frontend | React Router 8, Axios, Zustand 5, Recharts 3, Tailwind CSS 4, sonner, lucide-react | theo `package.json` |
| Kiểm thử | JUnit 5, MockMvc, Vitest | theo khung |
| Web server | Nginx, chỉ dùng khi triển khai | bản ổn định |

Máy phát triển chạy **trực tiếp, không cần Docker**. Thêm thư viện ngoài bảng này phải có PR riêng được duyệt.

> **Spring Boot 4 khác Spring Boot 3.** Agent hay sinh code kiểu cũ, cần để ý:
> - Starter web là `spring-boot-starter-webmvc`. Flyway cần `spring-boot-starter-flyway` và `flyway-mysql`.
> - Jackson 3: `ObjectMapper` nằm ở `tools.jackson.databind`, không phải `com.fasterxml.jackson.databind`. Riêng annotation vẫn ở `com.fasterxml.jackson.annotation`.
> - `@AutoConfigureMockMvc` nằm ở `org.springframework.boot.webmvc.test.autoconfigure`.
> - Dùng `jakarta.*`, không dùng `javax.persistence` hay `javax.validation`.
> - React Router 8 import từ `react-router`, không có gói `react-router-dom`.

## 3. Kiến trúc tổng thể

```mermaid
flowchart LR
  subgraph B[Trình duyệt]
    SPA[React SPA]
  end
  N[Nginx<br/>file tĩnh, chuyển /api]
  subgraph S[Spring Boot REST API]
    F[JwtAuthFilter] --> C[Controller] --> V[Service] --> R[Repository]
  end
  D[(MySQL)]
  M[SMTP]
  SPA -->|HTTPS| N -->|/api/**| F
  R -->|JDBC| D
  V -->|SMTP| M
```

- Backend **không lưu phiên**: mỗi request mang `Authorization: Bearer <JWT>`.
- Khi phát triển, Vite (cổng 5173) đóng vai Nginx và chuyển `/api` sang backend (cổng 8080).
- Khi triển khai, Nginx phục vụ `frontend/dist`, kết thúc HTTPS và chuyển `/api/**` vào backend.

### Cây thư mục

```text
.
├── ARCHITECTURE.md  AGENTS.md  README.md
├── .env.example  .gitignore  .github/
├── docs/api.md
├── deploy/nginx.conf                  # thêm khi triển khai
├── backend/
│   ├── pom.xml  mvnw  mvnw.cmd  .mvn/
│   └── src/
│       ├── main/java/com/fintrack/
│       │   ├── FintrackApplication.java
│       │   ├── common/                # config, security, exception, dto, event
│       │   ├── auth/  user/  category/  transaction/  budget/
│       │   ├── notification/  saving/  report/  insight/  admin/
│       ├── main/resources/
│       │   ├── application.yml
│       │   └── db/migration/          # V1__init.sql, V2__seed_categories.sql, ...
│       └── test/java/com/fintrack/    # cùng cấu trúc package với main
└── frontend/
    ├── package.json  vite.config.ts  tsconfig*.json  index.html
    └── src/
        ├── main.tsx  App.tsx  index.css
        ├── api/        # axiosClient.ts và một file cho mỗi module
        ├── store/      # authStore.ts, notificationStore.ts
        ├── router/     # index.tsx, PrivateRoute.tsx, AdminRoute.tsx
        ├── components/ # layout/, charts/, form/, ui/
        ├── pages/      # landing, auth, dashboard, transactions, categories, budgets, goals,
        │               # reports, notifications, profile, admin
        ├── types/      # kiểu dữ liệu khớp docs/api.md, một file cho mỗi module
        └── utils/      # format.ts (tiền, ngày)
```

## 4. Module backend và phụ thuộc

Chia theo **chức năng**, không chia theo tầng. Mỗi module là một package tự chứa đủ các tầng của nó:

```text
transaction/
├── TransactionController.java
├── TransactionService.java        # ghi dữ liệu và nghiệp vụ
├── TransactionQueryService.java   # số liệu tổng hợp cho module khác, chỉ đọc
├── TransactionRepository.java
├── Transaction.java               # entity
└── dto/                           # TransactionRequest, TransactionResponse, ...
```

```mermaid
flowchart TB
  auth --> user
  admin --> user & category & transaction
  insight --> report & transaction & category
  report --> transaction & category
  transaction --> category
  transaction -. TransactionChangedEvent .-> budget
  budget --> transaction & category & user & notification
  saving --> notification
```

Mũi tên A → B: A được gọi B. **Không có mũi tên thì không được gọi.** Mọi module đều dùng được `common`; `common` không được phụ thuộc module nào.

### Quy tắc ranh giới

1. Chỉ gọi module khác qua **Service công khai** ở bảng dưới. Không dùng Repository của module khác.
2. Tham chiếu giữa các module bằng **id** (`Long userId`, `Long categoryId`), không dùng `@ManyToOne` sang entity của module khác. Cách này tránh lazy loading, N+1 và ràng buộc chéo.
3. Service có thể trả entity cho module khác **đọc**. Chỉ module sở hữu mới được sửa entity.
4. `transaction` không biết `budget` tồn tại. Hai bên chỉ nối với nhau qua sự kiện.
5. Cần một hàm chưa có trong bảng: báo người phụ trách module đó, cập nhật bảng trong cùng PR.

### Hợp đồng giữa các module

Khung chung trên `master` có sẵn đủ các chữ ký này, phần chưa viết ném `UnsupportedOperationException`. Người phụ trách điền phần thân; người khác gọi và giả lập trong test. `Period` là record `(LocalDate from, LocalDate to)`, tính cả hai đầu.

| Module | Service và hàm công khai | Ai dùng |
| --- | --- | --- |
| user | `UserService.findByEmail(String): Optional<User>` | auth |
| | `UserService.create(email, rawPassword, fullName): User` | auth |
| | `UserService.recordFailedLogin(long userId)`, `resetFailedLogin(long userId)` | auth |
| | `UserService.changePassword(long userId, String rawPassword): User` (tăng `token_version`) | auth |
| | `UserService.getAlertThreshold(long userId): int` | budget |
| | `UserService.search(q, status, Pageable): Page<User>`, `getById(long): User`, `changeStatus(long, UserStatus)` | admin |
| | `UserService.countAll()`, `countActive()`, `countCreatedByPeriod(Period, GroupBy)` | admin |
| category | `CategoryService.getUsable(long userId, long categoryId): Category` (của mình hoặc hệ thống, chưa ẩn) | transaction, budget |
| | `CategoryService.getByIds(Collection<Long>): Map<Long, Category>` (kể cả đã ẩn) | transaction, budget, report, insight, admin |
| | `CategoryService.listSystem()`, `createSystem(dto)`, `updateSystem(id, dto)`, `hideSystem(id)` | admin |
| transaction | `TransactionQueryService.sumExpense(long userId, YearMonth, Long categoryIdOrNull): long` | budget |
| | `TransactionQueryService.totals(long userId, Period): Totals(income, expense)` | report |
| | `TransactionQueryService.sumByCategory(long userId, TxnType, Period): List<CategorySum>` | report |
| | `TransactionQueryService.sumByPeriod(long userId, Period, GroupBy): List<PeriodSum>` | report |
| | `TransactionQueryService.topCategoryByNote(long userId, TxnType, String note): Optional<Long>` | insight |
| | `TransactionQueryService.countByUser(long userId)`, `lastActivity(long userId)` | admin |
| | `TransactionQueryService.countAll()`, `systemStats(Period, GroupBy)` (chỉ số lượng và tổng tiền) | admin |
| budget | `BudgetAlertService.check(long userId, Set<BudgetKey>): List<BudgetAlert>` | nội bộ budget và listener |
| notification | `NotificationService.create(long userId, NotificationType, String message)` | budget, saving |
| report | `ReportService.summary(long userId, Period)`, `byCategory(long userId, TxnType, Period)` | insight |

### Nội dung `common`

| Package | Chứa |
| --- | --- |
| `config` | `SecurityConfig`, `CorsConfig`, `OpenApiConfig`, `TimeConfig` (bean `Clock`), `AppProperties` |
| `security` | `Role`, `UserStatus`, `JwtService`, `JwtAuthFilter`, `AuthUser` (record `id, role, status, tokenVersion`), `AuthUserLoader`, `RestAuthEntryPoint`, `RestAccessDeniedHandler` |
| `exception` | `AppException(HttpStatus, code, message)`, `GlobalExceptionHandler` |
| `dto` | `ApiResponse<T>`, `ErrorResponse`, `PageResponse<T>`, `Period`, `PeriodCount`, `GroupBy` (`DAY`, `MONTH`), `TxnType` |
| `event` | `TransactionChangedEvent`, `BudgetKey`, `BudgetAlert` |

`AuthUserLoader` là interface trong `common`, do module `user` cài đặt. Nhờ vậy filter nạp được người dùng mà `common` không phụ thuộc `user`.

## 5. Phân tầng và quy ước code backend

| Tầng | Làm | Không làm |
| --- | --- | --- |
| `JwtAuthFilter` | Xác thực token, nạp user, đặt `AuthUser` vào `SecurityContext` | Kiểm tra nghiệp vụ |
| Controller | Nhận HTTP, `@Valid` DTO, lấy `userId` từ `@AuthenticationPrincipal AuthUser`, trả `ApiResponse` | Chứa logic, gọi Repository |
| Service | Quy tắc BR, kiểm tra sở hữu, `@Transactional`, phát sự kiện | Biết về HTTP request/response |
| Repository | Spring Data JPA, `findByIdAndUserId`, `SUM`/`GROUP BY` | Quyết định nghiệp vụ |

- **DTO** là Java `record`. Không bao giờ trả entity ra ngoài API. Chuyển đổi bằng `static from(...)` ngay trong DTO, không dùng thư viện mapper.
- **Entity**: enum luôn dùng `@Enumerated(EnumType.STRING)`; khóa chính `GenerationType.IDENTITY`. Không dùng Lombok.
- **Tiêm phụ thuộc** qua constructor. Không tạo interface cho service chỉ có một cài đặt.
- **Transaction**: hàm ghi dùng `@Transactional`; hàm đọc dùng `@Transactional(readOnly = true)`. `spring.jpa.open-in-view=false`.
- **Không tin `userId` do client gửi.** DTO request không được có trường `userId`.
- **Tiền** là `long` (VND). Cấm `double`, `float`. Nhân trước, chia sau. Giới hạn 999.999.999.999 cho mỗi số nhập vào.
- **Thời gian**: `main()` gọi `TimeZone.setDefault("Asia/Ho_Chi_Minh")`. Ngày giao dịch là `LocalDate`, thời điểm là `Instant` (lưu UTC). Lấy "hôm nay" bằng `LocalDate.now(clock)` để test được.
- **Tổng hợp số liệu trong CSDL** bằng `SUM`/`GROUP BY`. Không tải hết giao dịch về rồi cộng.
- Tên lớp, hàm, biến bằng tiếng Anh; thông báo cho người dùng bằng tiếng Việt.

### Cấu hình bắt buộc trong `application.yml`

```yaml
spring:
  config.import: "optional:file:../.env[.properties]"   # chạy từ thư mục backend/
  datasource:
    url: ${DB_URL}
    username: ${DB_USER}
    password: ${DB_PASSWORD}
    hikari.transaction-isolation: TRANSACTION_READ_COMMITTED   # cần cho mục 8.2
  jpa:
    open-in-view: false
    hibernate.ddl-auto: validate
    properties.hibernate.jdbc.time_zone: UTC
  flyway.out-of-order: true
```

## 6. Cơ sở dữ liệu

```mermaid
erDiagram
  users ||--o{ transactions : "ghi"
  users ||--o{ budgets : "đặt"
  users ||--o{ saving_goals : "tạo"
  users ||--o{ notifications : "nhận"
  users ||--o{ password_reset_tokens : "yêu cầu"
  users |o--o{ categories : "NULL = hệ thống"
  categories ||--o{ transactions : "phân loại"
  categories |o--o{ budgets : "NULL = ngân sách tổng"
  saving_goals ||--o{ saving_deposits : "nhận"
```

Bảng → module sở hữu: `users` → user · `password_reset_tokens` → auth · `categories` → category · `transactions` → transaction · `budgets` → budget · `saving_goals`, `saving_deposits` → saving · `notifications` → notification.

| Dữ liệu | Cách xóa |
| --- | --- |
| Người dùng | Mềm: `status = DELETED`. Email vẫn bị giữ, không đăng ký lại được |
| Danh mục | Mềm: `is_hidden = TRUE`. Giao dịch cũ giữ nguyên |
| Giao dịch, ngân sách | Xóa thật |
| Mục tiêu | Xóa thật, các lần nạp bị xóa theo |

**Migration (Flyway):**

- Không sửa file đã merge. Thay đổi lược đồ là một file mới.
- File mới đặt tên theo thời gian để 5 người không trùng số: `V202612251030__add_xxx.sql`.
- Đổi lược đồ thì cập nhật entity và mục này trong cùng PR.
- Khóa UNIQUE của MySQL bỏ qua NULL, nên `budgets` và `categories` dùng `IFNULL(..., 0)` trong index. Giữ nguyên cách này.
- `transactions.note` và `users.full_name` dùng collation không dấu: tìm "ca phe" hay "dong da" vẫn ra "Cà phê", "Đống Đa". Tìm kiếm chỉ cần `LIKE`, và phải escape `%`, `_` trong từ khóa.

## 7. Bảo mật và xử lý lỗi

### Các cổng kiểm tra

| Cổng | Kiểm tra | Trượt | Nơi xử lý |
| --- | --- | --- | --- |
| 1 | Có token | 401 `UNAUTHENTICATED` | `JwtAuthFilter`, `RestAuthEntryPoint` |
| 2 | Đúng chữ ký, còn hạn, đúng `token_version` | 401 `TOKEN_INVALID` | `JwtAuthFilter` |
| 3 | Tài khoản `ACTIVE` | 403 `ACCOUNT_LOCKED` | `JwtAuthFilter` |
| 4 | Đúng vai trò, `/api/admin/**` cần `ADMIN` | 403 `FORBIDDEN` | `SecurityConfig` |
| 5 | Dữ liệu vào hợp lệ | 400 `VALIDATION_ERROR` kèm lỗi từng trường | `@Valid` |
| 6 | Bản ghi tồn tại và thuộc người dùng | 404 `NOT_FOUND` | Service |
| 7 | Thỏa quy tắc nghiệp vụ | 409 và mã riêng | Service |

Bản ghi của người khác luôn trả **404**, không trả 403, để không lộ rằng nó tồn tại.

- Endpoint công khai: `POST /api/auth/**`. Mọi thứ khác dưới `/api` cần token. Swagger chỉ bật ở profile `dev`.
- Lỗi phát sinh trong filter không tới được `GlobalExceptionHandler`, nên `RestAuthEntryPoint` và `RestAccessDeniedHandler` phải tự ghi JSON cùng định dạng.
- Tạo `JwtAuthFilter` trong `SecurityConfig` thay vì đánh dấu `@Component`, để nó không bị đăng ký thêm một lần ngoài chuỗi bảo mật.
- Tắt CSRF vì token nằm trong header, không nằm trong cookie. CORS chỉ cho phép `APP_BASE_URL`.

### JWT

HS256, hạn 24 giờ, claim gồm `sub` (id), `role`, `ver` (`token_version`). Mỗi request, filter đọc user từ CSDL và **lấy vai trò từ CSDL**, không tin claim `role`. Đổi hoặc đặt lại mật khẩu tăng `token_version` nên mọi token cũ mất hiệu lực; API đổi mật khẩu trả token mới. Đăng xuất là frontend xóa token.

### Mật khẩu

- BCrypt. Hợp lệ khi có 8–64 ký tự ASCII nhìn thấy được, có ít nhất một chữ và một số. Giới hạn này nằm trong mức 72 byte của BCrypt.
- Quên mật khẩu: sinh 32 byte ngẫu nhiên bằng `SecureRandom`, gửi qua email, chỉ lưu SHA-256. Hạn 30 phút, dùng một lần. API luôn trả cùng một thông báo dù email có tồn tại hay không. Thư được gửi `@Async` sau khi commit.

### Lỗi

`GlobalExceptionHandler` đưa mọi lỗi về một dạng:

```json
{ "code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ", "errors": { "amount": "Số tiền phải lớn hơn 0" } }
```

Service báo lỗi bằng `throw new AppException(...)`. `DataIntegrityViolationException` thành 409 `CONFLICT`. Lỗi không lường trước thành 500 `INTERNAL_ERROR`, chi tiết chỉ ghi vào log. Không ghi mật khẩu, token hay nội dung giao dịch vào log.

## 8. Các luồng xử lý chính

### 8.1. Đăng nhập (UC02)

1. `AuthService.login` tìm user theo email chữ thường. Không có hoặc đã `DELETED` → 401 `BAD_CREDENTIALS`.
2. `locked_until` còn hiệu lực → 403 `LOGIN_TEMP_LOCKED`, kể cả khi nhập đúng mật khẩu.
3. Sai mật khẩu → `recordFailedLogin`, rồi 401 `BAD_CREDENTIALS`. Lần thứ 5 đặt `locked_until = now + 15 phút` và đưa bộ đếm về 0.
4. Đúng mật khẩu nhưng `LOCKED` → 403 `ACCOUNT_LOCKED`.
5. Hợp lệ → `resetFailedLogin`, cấp JWT.

> `AuthService.login` **không** được gắn `@Transactional`. Nếu gắn, exception 401 sẽ rollback luôn bộ đếm và BR11 không bao giờ chạy. `recordFailedLogin` tự có transaction riêng và khóa dòng user khi tăng đếm.

### 8.2. Giao dịch và cảnh báo ngân sách (UC05, UC07, UC08)

```mermaid
sequenceDiagram
  participant UI as React
  participant C as TransactionController
  participant T as TransactionService
  participant L as BudgetEventListener
  participant A as BudgetAlertService
  UI->>C: POST /api/transactions
  C->>T: create(userId, dto)
  Note over T,A: một @Transactional duy nhất
  T->>T: kiểm tra danh mục (BR05), save
  T->>L: publish TransactionChangedEvent
  L->>A: check(userId, affected)
  A->>A: khóa ngân sách, SUM, so mức, tạo Notification
  A-->>L: danh sách cảnh báo
  L-->>T: event.alerts().addAll(...)
  T-->>C: giao dịch + cảnh báo
  C-->>UI: 201, UI hiện toast
```

```java
// common/event
record BudgetKey(int year, int month, long categoryId)
record BudgetAlert(long budgetId, String level, String categoryName, long spent, long limitAmount, String message)
record TransactionChangedEvent(long userId, Set<BudgetKey> affected, List<BudgetAlert> alerts)  // listener điền vào alerts
```

`affected` gồm khóa của khoản **Chi** ở trạng thái trước và sau:

| Thao tác | `affected` |
| --- | --- |
| Thêm, xóa khoản Chi | khóa của khoản đó |
| Sửa Chi → Chi | khóa cũ **và** khóa mới (có thể khác tháng hoặc danh mục) |
| Sửa Chi → Thu | khóa cũ |
| Sửa Thu → Chi | khóa mới |
| Chỉ có khoản Thu | rỗng, không phát sự kiện |

`BudgetAlertService.check`:

```text
với mỗi (năm, tháng) trong affected, theo thứ tự tăng dần:
    budgets = SELECT ... FOR UPDATE, các danh mục bị ảnh hưởng và ngân sách tổng, ORDER BY id
    với mỗi budget:
        spent = sumExpense(userId, tháng, budget.categoryId)     // null = tổng mọi khoản Chi
        mức   = OVER   nếu spent >= limit
                NEAR   nếu spent * 100 >= limit * alert_threshold
                NORMAL còn lại
        mức > last_alert_level → tạo Notification, lưu mức mới, thêm vào cảnh báo
        mức < last_alert_level → chỉ lưu mức mới (lần sau vẫn báo lại được)
        mức = last_alert_level → bỏ qua
```

Ràng buộc kỹ thuật, không được bỏ:

- Dùng `@EventListener` đồng bộ. **Không** dùng `@Async` hay `@TransactionalEventListener`, vì cảnh báo phải nằm trong cùng transaction và trả về trong cùng response.
- Khóa dòng ngân sách **trước** khi tính `SUM`, dưới mức cô lập `READ COMMITTED`. Với mức mặc định của MySQL (`REPEATABLE READ`), hai giao dịch đồng thời có thể không thấy nhau và bỏ sót cảnh báo.
- `BudgetService` gọi thẳng `check` sau khi thêm, sửa hạn mức hoặc sao chép ngân sách.
- Đổi `alert_threshold` trong hồ sơ có tác dụng từ lần kiểm tra tiếp theo, không quét lại ngân sách cũ.

### 8.3. Nạp tiền vào mục tiêu (UC10)

Trong một `@Transactional`: khóa dòng mục tiêu (`FOR UPDATE`, lọc theo `userId`) → 409 nếu đã `COMPLETED` → lưu `saving_deposits` → cộng `current_amount` → tính trạng thái → nếu vừa chuyển sang `COMPLETED` thì tạo thông báo `GOAL_COMPLETED`.

- Trạng thái do một hàm thuần quyết định: đủ tiền → `COMPLETED`; chưa đủ và quá `deadline` → `OVERDUE`; còn lại `IN_PROGRESS`.
- Không có job chạy nền. Khi đọc, DTO tính lại trạng thái bằng hàm trên, nên mục tiêu quá hạn luôn hiện đúng dù cột `status` chưa cập nhật.
- Gợi ý mỗi tháng = làm tròn lên (số còn thiếu ÷ số tháng còn lại). Số tháng còn lại tính tròn lên, tối thiểu 1. Ví dụ còn thiếu 9.000.000 đ trong 6 tháng → 1.500.000 đ.

### 8.4. Báo cáo và phần thông minh (UC11)

- Trang báo cáo gọi song song `summary`, `by-category`, `trend`.
- Kỳ trước là khoảng liền trước có **cùng số ngày**. Kỳ trước bằng 0 → phần trăm thay đổi là `null`, giao diện hiện "—".
- Dự báo chi cuối tháng = đã chi × số ngày của tháng ÷ số ngày đã qua (tính cả hôm nay). Ví dụ 4.000.000 đ sau 10 ngày, tháng 30 ngày → 12.000.000 đ. Chỉ áp dụng cho tháng hiện tại.
- Nhận xét tự động theo quy tắc: chi nhiều hơn thu; chi tăng từ 20% so với kỳ trước; một danh mục chiếm từ 40% tổng chi. Không khớp quy tắc nào → danh sách rỗng.
- Gợi ý danh mục: danh mục hay dùng nhất trong các giao dịch cũ của chính người dùng có ghi chú chứa từ khóa. Không có → tra bảng từ khóa cố định trong `insight` (vd. "cà phê" → Ăn uống). Vẫn không có → `null`.

## 9. Quy tắc nghiệp vụ nằm ở đâu

| Mã | Quy tắc | Nơi kiểm tra | Lỗi |
| --- | --- | --- | --- |
| BR01 | Email duy nhất, đúng định dạng | DTO, `UserService`, UNIQUE | 400 · 409 `EMAIL_EXISTS` |
| BR02 | Mật khẩu từ 8 ký tự, có chữ và số, lưu BCrypt | DTO, `UserService` | 400 |
| BR03 | Số tiền > 0, đơn vị VND | DTO, CHECK | 400 |
| BR04 | Ngày giao dịch và ngày nạp không ở tương lai | DTO `@PastOrPresent` | 400 |
| BR05 | Danh mục cùng loại với giao dịch | `TransactionService` | 409 `CATEGORY_TYPE_MISMATCH` |
| BR06 | Tối đa 1 ngân sách mỗi (người dùng, tháng, danh mục) | `BudgetService`, UNIQUE | 409 `BUDGET_EXISTS` |
| BR07 | Ngưỡng mặc định 80%, mỗi mức chỉ báo 1 lần | `BudgetAlertService` | — |
| BR08 | Chỉ xem, sửa dữ liệu của chính mình | Mọi Service, `findByIdAndUserId` | 404 |
| BR09 | Quản trị viên chỉ xem số liệu tổng hợp | `admin` chỉ gọi các hàm đếm, tổng hợp | — |
| BR10 | Danh mục chỉ được ẩn; "Khác" không được sửa, ẩn | `CategoryService` | 409 `CATEGORY_PROTECTED` |
| BR11 | Sai mật khẩu 5 lần thì khóa 15 phút | `UserService`, `AuthService` | 403 `LOGIN_TEMP_LOCKED` |

Quy tắc bổ sung:

- Ngân sách chỉ đặt cho danh mục **Chi**.
- Sửa giao dịch cũ vẫn giữ được danh mục đã ẩn; chọn mới thì không.
- Người dùng chỉ sửa, ẩn được danh mục **của mình**. Không đổi được loại Thu/Chi sau khi tạo.
- Quản trị viên không khóa, xóa được chính mình hay quản trị viên khác (409 `CANNOT_MODIFY_ADMIN`).

## 10. Frontend

Dữ liệu đi một chiều: thao tác → trang → `api/` hoặc store → backend → vẽ lại.

- **Trang không gọi Axios trực tiếp**, luôn qua `src/api/<module>Api.ts`. Hàm API trả thẳng phần `data` đã có kiểu.
- `axiosClient`: `baseURL = "/api"`, gắn JWT. Gặp 401, hoặc 403 `ACCOUNT_LOCKED`, ở endpoint **ngoài** `/auth/*` thì xóa token và về `/login`.
- `authStore` giữ token và user, lưu vào `localStorage`. `notificationStore` giữ số chưa đọc; làm mới khi chuyển trang và khi response có `alerts`. Dữ liệu nghiệp vụ để trong state của trang, không đưa vào store.
- `PrivateRoute` chặn khi chưa đăng nhập, `AdminRoute` chặn khi sai vai trò. Sau đăng nhập: `USER` → `/dashboard`, `ADMIN` → `/admin`. Guard chỉ để tiện dùng, backend vẫn kiểm tra lại.
- Response có `alerts` thì hiện toast cho từng cảnh báo.
- Lỗi 400 hiện ngay dưới trường tương ứng từ `errors`; lỗi khác hiện toast với `message`. Mọi trang có đủ trạng thái đang tải, rỗng và lỗi.
- Tiền và ngày luôn định dạng qua `utils/format.ts` (`Intl`, `vi-VN`, `dd/MM/yyyy`). Ngày gửi lên API dạng `yyyy-MM-dd`; không dùng `toISOString()` cho ngày vì sẽ lệch múi giờ.
- Các trang nạp bằng `lazy()` để biểu đồ không làm nặng trang đăng nhập.
- Giao diện tiếng Việt, dùng được ở bề rộng 360px và 1440px. Mọi ô nhập có `label`.
- Cấm `any` và `dangerouslySetInnerHTML`.

## 11. Chạy trên máy cá nhân

Cần JDK 21, Node.js 22 trở lên, MySQL 8.4.

```bash
# Ubuntu. Windows và macOS: dùng bộ cài JDK 21 (Temurin) và MySQL 8.4 chính thức
sudo apt install openjdk-21-jdk mysql-server

# Tạo CSDL phát triển và CSDL test (một lần)
sudo mysql <<'SQL'
CREATE DATABASE fintrack;
CREATE DATABASE fintrack_test;
CREATE USER 'fintrack'@'localhost' IDENTIFIED BY 'fintrack_dev';
GRANT ALL ON fintrack.* TO 'fintrack'@'localhost';
GRANT ALL ON fintrack_test.* TO 'fintrack'@'localhost';
SQL

cp .env.example .env     # điền JWT_SECRET và ADMIN_PASSWORD
```

| Việc | Lệnh | Địa chỉ |
| --- | --- | --- |
| Backend | `cd backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev` | http://localhost:8080 |
| Tài liệu API | — | http://localhost:8080/swagger-ui.html |
| Frontend | `cd frontend && npm ci && npm run dev` | http://localhost:5173 |

Flyway tự tạo bảng và danh mục hệ thống khi backend khởi động. Trên Windows dùng `mvnw.cmd`.

## 12. Kiểm thử

| Loại | Công cụ | Bắt buộc cho |
| --- | --- | --- |
| Đơn vị | JUnit, không nạp Spring | Hàm thuần: mức cảnh báo, trạng thái mục tiêu, gợi ý mỗi tháng, dự báo, kỳ trước |
| Tích hợp | `@SpringBootTest` + MockMvc + MySQL `fintrack_test`, `@Transactional` để tự rollback | Mỗi endpoint: một ca đúng, các mã lỗi trong `docs/api.md`, và **một ca người dùng B truy cập dữ liệu của A → 404** |
| Frontend | Vitest | Hàm trong `utils/` |

**Test đồng thời** (cảnh báo ngân sách, nạp tiền) phải tắt transaction của lớp test bằng `@Transactional(propagation = Propagation.NOT_SUPPORTED)`, vì luồng khác không thấy dữ liệu chưa commit; tự xóa dữ liệu trong `@AfterEach`.

Không dùng H2 vì lược đồ dựa vào index hàm và collation của MySQL. Test không được phụ thuộc ngày chạy: thay bean `Clock` bằng `Clock.fixed`.

Lệnh phải qua trước khi mở PR:

```bash
cd backend  && ./mvnw verify
cd frontend && npm run lint && npm run build && npm test
```

## 13. Vùng phụ trách

5 người làm song song trên khung chung, mỗi người một nhánh và một PR.

| Người | Backend | Frontend |
| --- | --- | --- |
| Khung chung (Công chuẩn bị trước) | `common`, entity của mọi bảng, chữ ký các Service, `UserService` nạp người dùng cho filter | khung app, `router`, `store`, `components/{layout,form,ui}`, `utils`, trang tạm |
| Công | auth, user, admin | — |
| Minh | category, transaction | `pages/categories`, `pages/transactions` |
| Đạt | notification, budget | `pages/notifications`, `pages/budgets`, `NotificationBell`, `notificationStore` |
| Quân | saving, report, insight | `pages/goals` |
| Trúc | — | `pages/{auth,profile,dashboard,reports,admin}`, `components/charts` |

Mỗi người viết file `api/` và `types/` cho trang của mình.

## 14. Khác biệt so với slide phân tích

Kiến trúc giữ nguyên theo slide. Các điểm dưới đây được bổ sung vì slide thiếu hoặc tự mâu thuẫn:

| Điểm | Slide | Ở đây | Lý do |
| --- | --- | --- | --- |
| Ngân sách tổng | `category_id` NULL | Thêm index `IFNULL` | UNIQUE bỏ qua NULL nên không chặn trùng (BR06) |
| Khóa đăng nhập | BR11, không có cột | `failed_login_count`, `locked_until` | Cần chỗ lưu |
| Quên mật khẩu | UC03, không có bảng | Bảng `password_reset_tokens` | Cần chỗ lưu |
| Đổi mật khẩu | Không nêu | `token_version` | Token cũ phải mất hiệu lực |
| Danh mục "Khác" | Không được xóa | Cột `is_protected` | Không dựa vào tên |
| Sửa giao dịch | Sự kiện mang một cặp tháng, danh mục | Mang tập khóa cũ và mới | Sửa có thể ảnh hưởng hai ngân sách |
| Ma trận CRUD | Người dùng chỉ đọc Category | Thêm, sửa, ẩn danh mục của mình | Theo UC06 |
| Phụ thuộc module | Hình vẽ thiếu vài mũi tên | budget → transaction, category, user; report → category; insight → transaction, category; admin → transaction | Cần để tính tổng chi, đọc ngưỡng, tên danh mục, số liệu hệ thống |
| Đóng gói | "Đóng gói được bằng Docker Compose" | Chạy trực tiếp trên máy | Nhóm chọn không dùng Docker |

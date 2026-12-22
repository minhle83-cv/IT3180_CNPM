-- Lược đồ gốc của hệ thống quản lý tài chính cá nhân (MySQL 8.4).
-- ĐÂY LÀ NGUỒN SỰ THẬT về CSDL. Entity JPA phải khớp file này (ddl-auto=validate).
-- Sau khi file được merge: KHÔNG sửa. Muốn đổi thì thêm migration mới (ARCHITECTURE.md, mục 6).
--
-- Quy ước: tiền = BIGINT, đơn vị VND · thời điểm = DATETIME(6), giờ UTC · ngày = DATE, theo giờ Việt Nam
--          số nguyên = INT · giá trị liệt kê = VARCHAR + CHECK (không dùng ENUM của MySQL)
-- Collation mặc định phân biệt dấu, không phân biệt hoa thường. Cột cần tìm kiếm không dấu ghi rõ ai_ci.

CREATE TABLE users (
    id                 BIGINT       NOT NULL AUTO_INCREMENT,
    email              VARCHAR(150) NOT NULL,                       -- BR01, Service đổi về chữ thường trước khi lưu
    password_hash      VARCHAR(100) NOT NULL,                       -- BR02, BCrypt
    full_name          VARCHAR(100) COLLATE utf8mb4_0900_ai_ci NOT NULL,
    role               VARCHAR(20)  NOT NULL DEFAULT 'USER',
    status             VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',      -- DELETED = xóa mềm (UC12)
    alert_threshold    INT          NOT NULL DEFAULT 80,            -- BR07, phần trăm
    failed_login_count INT          NOT NULL DEFAULT 0,             -- BR11
    locked_until       DATETIME(6)  NULL,                           -- BR11, khóa tạm 15 phút
    token_version      INT          NOT NULL DEFAULT 0,             -- tăng khi đổi mật khẩu để vô hiệu JWT cũ
    created_at         DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_users_email (email),
    KEY ix_users_created (created_at),
    CONSTRAINT ck_users_role CHECK (role IN ('USER', 'ADMIN')),
    CONSTRAINT ck_users_status CHECK (status IN ('ACTIVE', 'LOCKED', 'DELETED')),
    CONSTRAINT ck_users_threshold CHECK (alert_threshold BETWEEN 1 AND 99)
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_as_ci;

-- UC03. Chỉ lưu SHA-256 của token, không lưu token thô.
CREATE TABLE password_reset_tokens (
    id         BIGINT      NOT NULL AUTO_INCREMENT,
    user_id    BIGINT      NOT NULL,
    token_hash VARCHAR(64) NOT NULL,
    expires_at DATETIME(6) NOT NULL,                                -- lúc tạo + 30 phút
    used_at    DATETIME(6) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_prt_hash (token_hash),
    CONSTRAINT fk_prt_user FOREIGN KEY (user_id) REFERENCES users (id)
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_as_ci;

CREATE TABLE categories (
    id           BIGINT      NOT NULL AUTO_INCREMENT,
    user_id      BIGINT      NULL,                                  -- NULL = danh mục hệ thống
    name         VARCHAR(50) NOT NULL,
    type         VARCHAR(20) NOT NULL,                              -- không đổi được sau khi tạo
    icon         VARCHAR(30) NOT NULL,                              -- tên icon lucide, vd. 'utensils'
    is_hidden    BOOLEAN     NOT NULL DEFAULT FALSE,                -- BR10, xóa mềm
    is_protected BOOLEAN     NOT NULL DEFAULT FALSE,                -- danh mục "Khác": không sửa, không ẩn
    PRIMARY KEY (id),
    -- UNIQUE thường bỏ qua dòng có user_id NULL nên phải dùng IFNULL.
    UNIQUE KEY uk_categories_owner_name ((IFNULL(user_id, 0)), type, name),
    CONSTRAINT fk_categories_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT ck_categories_type CHECK (type IN ('INCOME', 'EXPENSE'))
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_as_ci;

CREATE TABLE transactions (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    user_id     BIGINT       NOT NULL,
    category_id BIGINT       NOT NULL,
    type        VARCHAR(20)  NOT NULL,                              -- phải trùng categories.type (BR05, Service kiểm tra)
    amount      BIGINT       NOT NULL,                              -- BR03
    txn_date    DATE         NOT NULL,                              -- BR04
    note        VARCHAR(255) COLLATE utf8mb4_0900_ai_ci NULL,
    created_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY ix_transactions_user_date (user_id, txn_date),
    KEY ix_transactions_date (txn_date),                            -- báo cáo hệ thống (UC15)
    CONSTRAINT fk_transactions_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_transactions_category FOREIGN KEY (category_id) REFERENCES categories (id),
    CONSTRAINT ck_transactions_type CHECK (type IN ('INCOME', 'EXPENSE')),
    CONSTRAINT ck_transactions_amount CHECK (amount > 0)
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_as_ci;

CREATE TABLE budgets (
    id               BIGINT      NOT NULL AUTO_INCREMENT,
    user_id          BIGINT      NOT NULL,
    category_id      BIGINT      NULL,                              -- NULL = ngân sách tổng của tháng
    month            INT         NOT NULL,
    year             INT         NOT NULL,
    limit_amount     BIGINT      NOT NULL,                          -- BR03
    last_alert_level VARCHAR(20) NOT NULL DEFAULT 'NORMAL',         -- BR07
    PRIMARY KEY (id),
    -- BR06. IFNULL để ngân sách tổng cũng chỉ có một dòng mỗi tháng.
    UNIQUE KEY uk_budgets_scope (user_id, year, month, (IFNULL(category_id, 0))),
    CONSTRAINT fk_budgets_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_budgets_category FOREIGN KEY (category_id) REFERENCES categories (id),
    CONSTRAINT ck_budgets_month CHECK (month BETWEEN 1 AND 12),
    CONSTRAINT ck_budgets_limit CHECK (limit_amount > 0),
    CONSTRAINT ck_budgets_level CHECK (last_alert_level IN ('NORMAL', 'NEAR', 'OVER'))
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_as_ci;

CREATE TABLE saving_goals (
    id             BIGINT       NOT NULL AUTO_INCREMENT,
    user_id        BIGINT       NOT NULL,
    name           VARCHAR(100) NOT NULL,
    target_amount  BIGINT       NOT NULL,                           -- BR03
    current_amount BIGINT       NOT NULL DEFAULT 0,                 -- luôn = SUM(saving_deposits.amount)
    deadline       DATE         NOT NULL,
    status         VARCHAR(20)  NOT NULL DEFAULT 'IN_PROGRESS',
    created_at     DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_goals_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT ck_goals_target CHECK (target_amount > 0),
    CONSTRAINT ck_goals_current CHECK (current_amount >= 0),
    CONSTRAINT ck_goals_status CHECK (status IN ('IN_PROGRESS', 'COMPLETED', 'OVERDUE'))
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_as_ci;

CREATE TABLE saving_deposits (
    id           BIGINT NOT NULL AUTO_INCREMENT,
    goal_id      BIGINT NOT NULL,
    amount       BIGINT NOT NULL,
    deposit_date DATE   NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_deposits_goal FOREIGN KEY (goal_id) REFERENCES saving_goals (id) ON DELETE CASCADE,
    CONSTRAINT ck_deposits_amount CHECK (amount > 0)
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_as_ci;

CREATE TABLE notifications (
    id         BIGINT       NOT NULL AUTO_INCREMENT,
    user_id    BIGINT       NOT NULL,
    type       VARCHAR(30)  NOT NULL,
    message    VARCHAR(255) NOT NULL,
    is_read    BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY ix_notifications_user (user_id, is_read, created_at),
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT ck_notifications_type CHECK (type IN ('BUDGET_NEAR', 'BUDGET_OVER', 'GOAL_COMPLETED'))
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_as_ci;

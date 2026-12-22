-- Dữ liệu demo cho toàn hệ thống. CHỈ DÙNG TRÊN MÁY PHÁT TRIỂN.
--
-- Chuẩn bị: điền ADMIN_PASSWORD trong .env rồi chạy backend ít nhất một lần để có bảng, danh mục và tài khoản ADMIN.
-- Chạy từ thư mục gốc của repo (PowerShell không có dấu "<" thì mở cmd):
--     mysql -u fintrack -p fintrack < scripts/demo-data.sql
--
-- Tài khoản, đăng nhập bằng CÙNG MẬT KHẨU với ADMIN trên máy bạn (script chép mã băm, không ghi mật khẩu vào repo):
--     demo1@fintrack.local   Người đi làm: đủ ngân sách, cảnh báo, mục tiêu ở cả 3 trạng thái
--     demo2@fintrack.local   Sinh viên: ít dữ liệu hơn, dùng để thử việc không thấy dữ liệu của nhau
--
-- Chạy lại bao nhiêu lần cũng được: dữ liệu của 2 tài khoản này bị xóa rồi tạo lại, tài khoản khác không bị đụng tới.
-- Mọi ngày tính theo CURDATE(), khoản nào rơi vào tương lai thì bỏ qua.

SET NAMES utf8mb4 COLLATE utf8mb4_0900_as_ci;
SET time_zone = '+07:00';                       -- để CURDATE() là ngày Việt Nam; thời điểm vẫn ghi bằng UTC_TIMESTAMP

START TRANSACTION;

-- 1. Tài khoản. Giữ nguyên id khi chạy lại để không bị văng khỏi phiên đăng nhập.
--    Báo "Column 'password_hash' cannot be null" nghĩa là chưa có tài khoản ADMIN, xem phần chuẩn bị ở trên.
SET @password_hash = (
    SELECT password_hash FROM users WHERE role = 'ADMIN' AND password_hash LIKE '$2%' ORDER BY id LIMIT 1);

INSERT INTO users (email, password_hash, full_name, alert_threshold, created_at) VALUES
    ('demo1@fintrack.local', @password_hash, 'Nguyễn Minh Anh', 80, UTC_TIMESTAMP(6) - INTERVAL 100 DAY),
    ('demo2@fintrack.local', @password_hash, 'Trần Quốc Bảo', 70, UTC_TIMESTAMP(6) - INTERVAL 95 DAY)
    AS new
ON DUPLICATE KEY UPDATE
    password_hash = new.password_hash, full_name = new.full_name, alert_threshold = new.alert_threshold,
    role = 'USER', status = 'ACTIVE', failed_login_count = 0, locked_until = NULL;

SET @demo1 = (SELECT id FROM users WHERE email = 'demo1@fintrack.local');
SET @demo2 = (SELECT id FROM users WHERE email = 'demo2@fintrack.local');

-- 2. Xóa dữ liệu cũ của 2 tài khoản, theo thứ tự khóa ngoại.
DELETE FROM password_reset_tokens WHERE user_id IN (@demo1, @demo2);
DELETE FROM notifications WHERE user_id IN (@demo1, @demo2);
DELETE FROM saving_goals WHERE user_id IN (@demo1, @demo2);   -- saving_deposits bị xóa theo
DELETE FROM budgets WHERE user_id IN (@demo1, @demo2);
DELETE FROM transactions WHERE user_id IN (@demo1, @demo2);
DELETE FROM categories WHERE user_id IN (@demo1, @demo2);

-- 3. Danh mục riêng.
INSERT INTO categories (user_id, name, type, icon) VALUES
    (@demo1, 'Thú cưng', 'EXPENSE', 'paw-print'),
    (@demo2, 'Câu lạc bộ', 'EXPENSE', 'tag');

-- 4. Giao dịch 3 tháng. Mỗi dòng là một khoản lặp lại vào cùng một ngày trong tháng (tối đa 28 để tháng nào cũng có);
--    ba cột cuối là số tiền của tháng này, tháng trước, hai tháng trước. NULL = tháng đó không có khoản này.
INSERT INTO transactions (user_id, category_id, type, amount, txn_date, note, created_at)
SELECT d.user_id, c.id, c.type, d.amount, d.txn_date, d.note,
       LEAST(TIMESTAMP(d.txn_date, '05:00:00'), UTC_TIMESTAMP(6))
FROM (
    SELECT t.user_id, t.type, t.category, t.note,
           CASE m.months_ago WHEN 0 THEN t.this_month WHEN 1 THEN t.last_month ELSE t.two_months_ago END AS amount,
           DATE_FORMAT(CURDATE(), '%Y-%m-01') - INTERVAL m.months_ago MONTH + INTERVAL t.day - 1 DAY AS txn_date
    FROM (VALUES ROW(0), ROW(1), ROW(2)) AS m (months_ago)
    CROSS JOIN (VALUES
        ROW(@demo1,  1, 'EXPENSE', 'Nhà ở',     'Tiền thuê nhà',            3500000, 3500000, 3500000),
        ROW(@demo1,  1, 'EXPENSE', 'Ăn uống',   'Cà phê sáng',                45000,   45000,   40000),
        ROW(@demo1,  2, 'EXPENSE', 'Đi lại',    'Đổ xăng',                    90000,   80000,   85000),
        ROW(@demo1,  3, 'EXPENSE', 'Ăn uống',   'Đi chợ cuối tuần',          650000,  600000,  580000),
        ROW(@demo1,  5, 'INCOME',  'Lương',     'Lương tháng',             15000000, 15000000, 15000000),
        ROW(@demo1,  6, 'EXPENSE', 'Hóa đơn',   'Tiền điện',                 420000,  460000,  510000),
        ROW(@demo1,  6, 'EXPENSE', 'Hóa đơn',   'Internet',                  220000,  220000,  220000),
        ROW(@demo1,  7, 'EXPENSE', 'Thú cưng',  'Thức ăn cho mèo',           250000,  250000,    NULL),
        ROW(@demo1,  8, 'EXPENSE', 'Ăn uống',   'Ăn tối với bạn bè',         480000,  350000,  300000),
        ROW(@demo1,  9, 'EXPENSE', 'Mua sắm',   'Áo khoác',                  890000,    NULL,  450000),
        ROW(@demo1, 10, 'EXPENSE', 'Học tập',   'Khóa học tiếng Anh',        800000,  800000,  800000),
        ROW(@demo1, 11, 'EXPENSE', 'Ăn uống',   'Đi chợ',                    720000,  580000,  610000),
        ROW(@demo1, 12, 'EXPENSE', 'Giải trí',  'Xem phim',                  240000,  180000,  120000),
        ROW(@demo1, 14, 'EXPENSE', 'Đi lại',    'Grab đi làm',               165000,  120000,  140000),
        ROW(@demo1, 15, 'INCOME',  'Làm thêm',  'Viết bài cộng tác',        2000000, 1500000,    NULL),
        ROW(@demo1, 16, 'EXPENSE', 'Ăn uống',   'Đặt tiệc sinh nhật',        950000,    NULL,    NULL),
        ROW(@demo1, 17, 'EXPENSE', 'Sức khỏe',  'Khám răng',                   NULL,  600000,    NULL),
        ROW(@demo1, 18, 'EXPENSE', 'Mua sắm',   'Mua đồ gia dụng',           560000, 1250000,  300000),
        ROW(@demo1, 20, 'EXPENSE', 'Ăn uống',   'Lẩu cuối tuần',             520000,  450000,  380000),
        ROW(@demo1, 21, 'EXPENSE', 'Giải trí',  'Vé ca nhạc',                  NULL,  950000,    NULL),
        ROW(@demo1, 23, 'EXPENSE', 'Đi lại',    'Bảo dưỡng xe máy',            NULL,    NULL,  350000),
        ROW(@demo1, 25, 'EXPENSE', 'Ăn uống',   'Đi chợ',                    630000,  590000,  560000),
        ROW(@demo1, 26, 'INCOME',  'Thưởng',    'Thưởng dự án',                NULL, 1000000,    NULL),
        ROW(@demo1, 28, 'EXPENSE', 'Khác',      'Mừng cưới',                 500000,    NULL,  500000),

        ROW(@demo2,  1, 'INCOME',  'Khác',      'Bố mẹ gửi',                3500000, 3500000, 3500000),
        ROW(@demo2,  1, 'EXPENSE', 'Ăn uống',   'Bún chả',                    40000,   40000,   35000),
        ROW(@demo2,  2, 'EXPENSE', 'Nhà ở',     'Tiền phòng trọ',           1300000, 1300000, 1300000),
        ROW(@demo2,  4, 'EXPENSE', 'Ăn uống',   'Cơm căng tin cả tuần',      350000,  300000,  280000),
        ROW(@demo2,  8, 'EXPENSE', 'Học tập',   'Mua giáo trình',            280000,    NULL,  420000),
        ROW(@demo2, 10, 'INCOME',  'Làm thêm',  'Gia sư',                   1200000, 1200000,  800000),
        ROW(@demo2, 12, 'EXPENSE', 'Ăn uống',   'Trà sữa',                    55000,   60000,   50000),
        ROW(@demo2, 13, 'EXPENSE', 'Câu lạc bộ', 'Quỹ câu lạc bộ',           100000,  100000,    NULL),
        ROW(@demo2, 15, 'EXPENSE', 'Đi lại',    'Vé xe buýt tháng',          100000,  100000,  100000),
        ROW(@demo2, 18, 'EXPENSE', 'Ăn uống',   'Liên hoan lớp',             450000,  420000,  300000),
        ROW(@demo2, 22, 'EXPENSE', 'Giải trí',  'Chơi game',                 150000,  200000,  100000),
        ROW(@demo2, 25, 'EXPENSE', 'Ăn uống',   'Đi chợ nấu ăn',             320000,  350000,  310000)
    ) AS t (user_id, day, type, category, note, this_month, last_month, two_months_ago)
) AS d
JOIN categories c
    ON c.name = d.category AND c.type = d.type AND (c.user_id IS NULL OR c.user_id = d.user_id)
WHERE d.amount IS NOT NULL AND d.txn_date <= CURDATE();

-- 5. Ngân sách tháng này và tháng trước. category NULL = ngân sách tổng.
INSERT INTO budgets (user_id, category_id, month, year, limit_amount)
SELECT b.user_id, c.id, MONTH(p.first_day), YEAR(p.first_day), b.limit_amount
FROM (VALUES
        ROW(@demo1, NULL,       12000000),
        ROW(@demo1, 'Ăn uống',   3000000),
        ROW(@demo1, 'Mua sắm',   1500000),
        ROW(@demo1, 'Giải trí',  1000000),
        ROW(@demo2, NULL,        4000000),
        ROW(@demo2, 'Ăn uống',   1200000)
    ) AS b (user_id, category, limit_amount)
CROSS JOIN (
    SELECT DATE_FORMAT(CURDATE(), '%Y-%m-01') - INTERVAL n.months_ago MONTH AS first_day
    FROM (VALUES ROW(0), ROW(1)) AS n (months_ago)
) AS p
LEFT JOIN categories c ON c.name = b.category AND c.type = 'EXPENSE' AND c.user_id IS NULL
WHERE b.category IS NULL OR c.id IS NOT NULL;

-- Mức cảnh báo tính từ số đã chi, cùng công thức với BudgetAlertService (ARCHITECTURE.md mục 8.2).
UPDATE budgets b
JOIN users u ON u.id = b.user_id
JOIN (
    SELECT b2.id, COALESCE(SUM(t.amount), 0) AS spent
    FROM budgets b2
    LEFT JOIN transactions t
        ON t.user_id = b2.user_id AND t.type = 'EXPENSE'
        AND YEAR(t.txn_date) = b2.year AND MONTH(t.txn_date) = b2.month
        AND (b2.category_id IS NULL OR t.category_id = b2.category_id)
    WHERE b2.user_id IN (@demo1, @demo2)
    GROUP BY b2.id
) AS s ON s.id = b.id
SET b.last_alert_level = CASE
    WHEN s.spent >= b.limit_amount THEN 'OVER'
    WHEN s.spent * 100 >= b.limit_amount * u.alert_threshold THEN 'NEAR'
    ELSE 'NORMAL' END;

-- 6. Mục tiêu tiết kiệm: đang thực hiện, hoàn thành, quá hạn.
INSERT INTO saving_goals (user_id, name, target_amount, deadline, created_at) VALUES
    (@demo1, 'Mua laptop mới',     20000000, CURDATE() + INTERVAL 6 MONTH,  UTC_TIMESTAMP(6) - INTERVAL 80 DAY),
    (@demo1, 'Du lịch Đà Nẵng',     5000000, CURDATE() + INTERVAL 1 MONTH,  UTC_TIMESTAMP(6) - INTERVAL 80 DAY),
    (@demo1, 'Sửa xe máy',          3000000, CURDATE() - INTERVAL 10 DAY,   UTC_TIMESTAMP(6) - INTERVAL 80 DAY),
    (@demo2, 'Mua xe đạp',          2500000, CURDATE() + INTERVAL 4 MONTH,  UTC_TIMESTAMP(6) - INTERVAL 60 DAY);

INSERT INTO saving_deposits (goal_id, amount, deposit_date)
SELECT g.id, d.amount, CURDATE() - INTERVAL d.days_ago DAY
FROM (VALUES
        ROW(@demo1, 'Mua laptop mới',   4000000, 75),
        ROW(@demo1, 'Mua laptop mới',   3500000, 45),
        ROW(@demo1, 'Mua laptop mới',   3500000, 14),
        ROW(@demo1, 'Du lịch Đà Nẵng',  2000000, 70),
        ROW(@demo1, 'Du lịch Đà Nẵng',  2000000, 40),
        ROW(@demo1, 'Du lịch Đà Nẵng',  1000000,  9),
        ROW(@demo1, 'Sửa xe máy',       1200000, 50),
        ROW(@demo2, 'Mua xe đạp',        500000, 38),
        ROW(@demo2, 'Mua xe đạp',        500000,  7)
    ) AS d (user_id, goal, amount, days_ago)
JOIN saving_goals g ON g.user_id = d.user_id AND g.name = d.goal;

UPDATE saving_goals g
JOIN (SELECT goal_id, SUM(amount) AS total FROM saving_deposits GROUP BY goal_id) AS s ON s.goal_id = g.id
SET g.current_amount = s.total,
    g.status = CASE
        WHEN s.total >= g.target_amount THEN 'COMPLETED'
        WHEN g.deadline < CURDATE() THEN 'OVERDUE'
        ELSE 'IN_PROGRESS' END
WHERE g.user_id IN (@demo1, @demo2);

-- 7. Thông báo, sinh từ chính ngân sách và mục tiêu ở trên nên luôn khớp số liệu. Của tháng trước coi như đã đọc.
INSERT INTO notifications (user_id, type, message, is_read, created_at)
SELECT b.user_id,
       IF(b.last_alert_level = 'OVER', 'BUDGET_OVER', 'BUDGET_NEAR'),
       CONCAT('Ngân sách ', IF(c.id IS NULL, 'tổng', CONCAT('danh mục ', c.name)),
              ' tháng ', b.month, '/', b.year,
              IF(b.last_alert_level = 'OVER', ' đã đạt hoặc vượt hạn mức.', ' đã gần vượt hạn mức.')),
       b.year * 12 + b.month < YEAR(CURDATE()) * 12 + MONTH(CURDATE()),
       -- lúc ghi khoản chi gần nhất thuộc ngân sách đó
       (SELECT MAX(t.created_at) FROM transactions t
        WHERE t.user_id = b.user_id AND t.type = 'EXPENSE'
          AND YEAR(t.txn_date) = b.year AND MONTH(t.txn_date) = b.month
          AND (b.category_id IS NULL OR t.category_id = b.category_id))
FROM budgets b
LEFT JOIN categories c ON c.id = b.category_id
WHERE b.user_id IN (@demo1, @demo2) AND b.last_alert_level <> 'NORMAL';

INSERT INTO notifications (user_id, type, message, is_read, created_at)
SELECT g.user_id, 'GOAL_COMPLETED', CONCAT('Chúc mừng! Bạn đã hoàn thành mục tiêu "', g.name, '"'), FALSE,
       TIMESTAMP((SELECT MAX(d.deposit_date) FROM saving_deposits d WHERE d.goal_id = g.id), '05:00:00')
FROM saving_goals g
WHERE g.user_id IN (@demo1, @demo2) AND g.status = 'COMPLETED';

COMMIT;

Hệ thống quản lý tài chính cá nhân thông minh
1. Mục tiêu của hệ thống
Đề tài hướng đến việc xây dựng một website quản lý tài chính cá nhân, hỗ trợ người dùng theo dõi và kiểm soát các khoản thu nhập, chi tiêu hàng ngày. Hệ thống giúp số hóa các công việc quản lý tài chính cơ bản: từ ghi nhận giao dịch, phân loại thu chi, thiết lập ngân sách đến theo dõi mục tiêu tiết kiệm và xem báo cáo thống kê, nhằm giảm việc ghi chép thủ công và giúp người dùng có cái nhìn rõ ràng hơn về tình hình tài chính cá nhân.
2. Đối tượng sử dụng
Hệ thống có 2 nhóm người dùng chính:
- Người dùng cá nhân:đăng ký tài khoản, quản lý thông tin cá nhân, ghi nhận các khoản thu chi, quản lý ngân sách, đặt mục tiêu tiết kiệm và theo dõi tình hình tài chính.
- Quản trị viên:quản lý tài khoản người dùng, danh mục thu chi và theo dõi các thông tin tổng quan của hệ thống.
3. Yêu cầu chức năng chính
- Phân hệ Người dùng:
Đăng ký, đăng nhập, quản lý thông tin tài khoản cá nhân.
Thêm, sửa, xóa và xem các giao dịch thu nhập, chi tiêu.
Phân loại giao dịch theo các danh mục như ăn uống, mua sắm, học tập, đi lại, giải trí...
Thiết lập ngân sách chi tiêu theo tháng và theo từng danh mục.
Thiết lập và theo dõi mục tiêu tiết kiệm cá nhân.
Xem tổng thu nhập, tổng chi tiêu, số dư và thống kê chi tiêu theo thời gian dưới dạng bảng hoặc biểu đồ.
Nhận cảnh báo khi chi tiêu gần hoặc vượt quá ngân sách đã thiết lập.
- Phân hệ Quản trị viên:
Quản lý tài khoản người dùng.
Quản lý các danh mục thu nhập và chi tiêu trong hệ thống.
Xem thông tin tổng quan về số lượng người dùng và các giao dịch được thực hiện.
Xem báo cáo thống kê tổng quan của hệ thống theo thời gian.
4. Yêu cầu phi chức năng
- Bảo mật: Thông tin tài khoản và dữ liệu tài chính của người dùng được bảo vệ, người dùng chỉ có thể truy cập và quản lý dữ liệu của chính mình.
- Dễ sử dụng: Giao diện đơn giản, trực quan, các thao tác thêm và theo dõi thu chi dễ thực hiện, phù hợp với người dùng phổ thông.
- Hiệu năng: Hệ thống có thời gian phản hồi nhanh đối với các thao tác cơ bản như đăng nhập, thêm giao dịch, tìm kiếm và xem thống kê.
- Khả năng mở rộng: Hệ thống được thiết kế để có thể bổ sung thêm các chức năng như xuất báo cáo, thông báo nhắc nhở hoặc phân tích thói quen chi tiêu trong các phiên bản sau.

---

# Cài đặt và chạy

Backend Spring Boot, frontend React, CSDL MySQL. Kiến trúc: [ARCHITECTURE.md](ARCHITECTURE.md) · API: [docs/api.md](docs/api.md) · Luật làm việc: [AGENTS.md](AGENTS.md)

## 1. Cài công cụ

| Công cụ | Ubuntu | Windows |
| --- | --- | --- |
| JDK 21 | `sudo apt install openjdk-21-jdk` | [Temurin 21](https://adoptium.net), chọn cả mục **Set JAVA_HOME** |
| MySQL 8.4 | `sudo apt install mysql-server` | [MySQL Installer](https://dev.mysql.com/downloads/mysql/8.4.html) |
| Node.js 22 trở lên | [nodejs.org](https://nodejs.org) | [nodejs.org](https://nodejs.org) |

Kiểm tra: `java -version`, `mysql --version`, `node -v`.

## 2. Tạo CSDL (một lần)

Mở MySQL bằng tài khoản root (Ubuntu: `sudo mysql`; Windows: *MySQL Command Line Client*) rồi chạy:

```sql
CREATE DATABASE fintrack;
CREATE DATABASE fintrack_test;
CREATE USER 'fintrack'@'localhost' IDENTIFIED BY 'fintrack_dev';
GRANT ALL ON fintrack.* TO 'fintrack'@'localhost';
GRANT ALL ON fintrack_test.* TO 'fintrack'@'localhost';
```

## 3. Tạo file `.env`

Chép `.env.example` thành `.env` ở thư mục gốc, rồi điền `JWT_SECRET` (chuỗi ngẫu nhiên từ 32 ký tự) và `ADMIN_PASSWORD`. Không commit file này.

## 4. Chạy

Mở hai cửa sổ dòng lệnh. Trên Windows dùng `.\mvnw.cmd` thay cho `./mvnw`.

```bash
cd backend
./mvnw spring-boot:run "-Dspring-boot.run.profiles=dev"
```

```bash
cd frontend
npm ci
npm run dev
```

Mở http://localhost:5173. Tài liệu API: http://localhost:8080/swagger-ui.html

## 5. Kiểm tra trước khi mở PR

```bash
cd backend && ./mvnw verify
cd frontend && npm run lint && npm run build && npm test
```

## 6. Lỗi thường gặp

| Hiện tượng | Cách sửa |
| --- | --- |
| `Access denied for user 'fintrack'` | Chưa làm bước 2, hoặc `DB_PASSWORD` trong `.env` khác mật khẩu đã tạo |
| `Communications link failure` | MySQL chưa chạy. Ubuntu: `sudo systemctl start mysql`; Windows: bật dịch vụ MySQL trong *Services* |
| `Could not resolve placeholder 'DB_URL'` | Chưa có `.env` ở thư mục gốc, hoặc không chạy lệnh từ trong thư mục `backend` |
| `JWT_SECRET phải dài ít nhất 32 byte` | `JWT_SECRET` đang trống hoặc quá ngắn |
| `Port 8080 was already in use` | Tắt chương trình đang chiếm cổng 8080 |
| `JAVA_HOME ... not defined correctly` | Cài lại JDK 21 và mở cửa sổ dòng lệnh mới |
| `Migration checksum mismatch` | Có người sửa migration cũ. Báo cả nhóm; trên máy mình xóa và tạo lại CSDL `fintrack` |

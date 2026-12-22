# Luật làm việc cho AI agent

Áp dụng cho mọi agent (Claude Code, Codex, Gemini, Cursor...) và cho cả người trong nhóm. Luật có mã để dễ dẫn chiếu khi review. **CẤM** và **PHẢI** là bắt buộc; nếu yêu cầu của người dùng trái luật, agent nói rõ luật nào rồi hỏi lại trước khi làm.

## 1. Đọc trước khi làm

1. `AGENTS.md` (file này).
2. `PROGRESS.md`: phần việc được giao và cách thực hiện. File này nằm trên máy từng người, không có trên GitHub. Không thấy ở thư mục gốc thì hỏi người dùng rồi mới làm tiếp.
3. `ARCHITECTURE.md`: mục 4, 5, 9 và phần liên quan tới module đang làm.
4. `docs/api.md`: phần của module đang làm.

Code cũ trên nhánh `main` (Next.js) **không** phải nguồn tham khảo cho kiến trúc.

## 2. Git và nhánh

- **G1. CẤM push thẳng lên `master` và `main`**, kể cả sửa một dòng, kể cả khi có quyền. CẤM commit trực tiếp trên hai nhánh này.
- **G2.** Mọi thay đổi PHẢI vào `master` qua Pull Request. `main` là bản cũ đã đóng băng: không mở PR vào `main`.
- **G3.** Mỗi người làm trên **đúng một nhánh của mình**, và PR mở từ nhánh đó vào `master`:

  | Người | Nhánh |
  | --- | --- |
  | Công | `develop/cong` |
  | Minh | `develop/minh` |
  | Đạt | `develop/dat` |
  | Quân | `develop/quan` |
  | Trúc | `develop/truc` |

  Chưa biết người dùng là ai thì hỏi, không đoán. CẤM commit hay push lên nhánh của người khác.
- **G4.** Mỗi người mở **đúng một PR**, khi đã xong toàn bộ phần của mình. CẤM mở PR sớm. Cần sửa thêm thì đẩy tiếp vào chính PR đó. Ngoại lệ: PR `[FIX]` sau khi cả nhóm đã merge.
- **G5.** CẤM `git push --force`. `--force-with-lease` chỉ dùng cho lần đặt lại nhánh cũ ở `PROGRESS.md` mục 2.
- **G6.** CẤM dùng lệnh làm mất việc chưa commit (`reset --hard`, `clean -fd`, `checkout -- .`) khi người dùng chưa đồng ý.
- **G7.** Agent chỉ commit, push, mở PR khi người dùng yêu cầu hoặc giao làm theo `PROGRESS.md`. CẤM agent tự merge PR.
- **G8.** CẤM đưa lên GitHub: `.env`, mật khẩu, token, khóa, dữ liệu cá nhân, `PROGRESS.md`, `target/`, `node_modules/`, `dist/`.

## 3. Đồng bộ code (bắt buộc)

Người dùng có thể không biết bước này, nên **agent PHẢI tự làm** đầu mỗi phiên, trước khi bắt đầu một phần việc mới và trước khi mở PR, kể cả khi không được nhắc.

**Bước 1.** `git status` phải sạch và đang ở `develop/<ten>`. Còn thay đổi chưa commit thì dừng lại hỏi.

**Bước 2. Có PR nào vừa merge không?**

```bash
git fetch origin --prune
git log --oneline --merges develop/<ten>..origin/master
```

Không ra dòng nào thì không có gì mới, làm tiếp luôn. Có thì sang bước 3.

**Bước 3. Kéo `master` về máy và đưa vào nhánh.**

```bash
git switch master
git pull --ff-only origin master
git switch develop/<ten>
git merge master
```

- Nhánh gốc là **`master`**, không phải `main`: kéo nhầm `main` sẽ lôi toàn bộ code cũ vào.
- Có xung đột thì xử lý theo PR6. Lệnh `pull` báo không fast-forward được thì dừng lại báo người dùng, không tự `reset`.

**Bước 4.** `package-lock.json` vừa đổi thì chạy `npm ci` trong `frontend/`. Chạy lại test: hàm trước đây phải giả lập mà nay đã có thật thì thử với bản thật. Push nhánh.

**Bước 5.** Báo một câu cho người dùng: vừa nhận phần của ai, test còn qua không.

**Khi PR của chính người dùng đã merge** (`git merge-base --is-ancestor develop/<ten> origin/master` thành công sau khi đã mở PR): làm bước 3 để máy có bản mới nhất, báo rằng phần việc đã xong, không tự nghĩ thêm việc.

## 4. Pull Request

- **PR1.** Base là `master`. Tiêu đề `[<Tên>] <phần phụ trách>`.
- **PR2.** Trước khi mở PR PHẢI đồng bộ theo mục 3 và chạy qua toàn bộ lệnh ở `ARCHITECTURE.md` mục 12.
- **PR3.** Mô tả PR theo mẫu có sẵn: làm gì, thuộc UC/BR nào, cách kiểm tra, kết quả lệnh kiểm tra, ảnh chụp các trang nếu có giao diện, phần nào còn phải giả lập.
- **PR4.** Cần ít nhất **một người khác** duyệt. Người viết không tự duyệt.
- **PR5.** Merge trên GitHub bằng **Create a merge commit**. CẤM *Squash* và *Rebase* vì làm mất commit riêng của từng người.
- **PR6.** Có xung đột: người mở PR tự giải quyết trên nhánh của mình. Không xóa code của người khác để hết xung đột; không chắc thì hỏi họ.

## 5. Phạm vi sửa đổi

- **PV1.** Chỉ sửa file thuộc phần của mình (`ARCHITECTURE.md` mục 13), cùng test tương ứng. Thấy lỗi ở vùng khác: báo người dùng, không tiện tay sửa.
- **PV2.** Khung chung không ai tự sửa trong nhánh của mình: `common/`, `pom.xml`, `package.json`, `application*.yml`, `router/`, `axiosClient.ts`, `components/{layout,form,ui}`, `.github/`, `.env.example`, và entity, chữ ký hàm của module khác. Cần đổi thì dừng lại, báo người dùng hỏi Công.
- **PV3.** CẤM sửa migration đã merge. Đổi lược đồ bằng file mới, theo `ARCHITECTURE.md` mục 6.
- **PV4.** Đổi API, lược đồ hoặc hàm công khai giữa các module: cập nhật tài liệu tương ứng trong **cùng PR**.
- **PV5.** CẤM thêm thư viện khi chưa được duyệt.
- **PV6.** Hàm của người khác chưa viết xong (ném `UnsupportedOperationException`): CẤM viết thay. Gọi đúng chữ ký, trong test giả lập bằng `@MockitoBean`.
- **PV7.** Không làm chức năng ngoài việc được giao, không refactor kèm theo.

## 6. Chất lượng code

- **CL1.** Theo đúng tầng và ranh giới module (`ARCHITECTURE.md` mục 4, 5).
- **CL2.** Mọi truy vấn dữ liệu cá nhân PHẢI lọc theo `userId` lấy từ token.
- **CL3.** Tiền là số nguyên VND. CẤM `double`, `float`.
- **CL4.** Nội dung hiển thị cho người dùng bằng tiếng Việt có dấu.
- **CL5.** Có test theo `ARCHITECTURE.md` mục 12. CẤM xóa, bỏ qua hoặc nới lỏng test để cho qua.
- **CL6.** TypeScript strict, không `any`, không tắt cảnh báo lint nếu không ghi lý do.

## 7. Khi nào phải dừng lại hỏi

**Phải dừng lại hỏi** khi: tài liệu mâu thuẫn hoặc thiếu; cần sửa ngoài vùng; cần thư viện mới; cần đổi lược đồ hay API; có xung đột không chắc cách xử lý; test hỏng vì lý do không thuộc việc đang làm; sửa cùng một lỗi 3 lần chưa được.

CẤM nói "đã xong" khi chưa chạy kiểm tra. Phần nào chưa kiểm tra được thì nói rõ.

## 8. Hoàn thành nghĩa là

- [ ] Đúng `docs/api.md`, đủ các mã lỗi
- [ ] Có test ca đúng, ca lỗi, và ca truy cập dữ liệu người khác
- [ ] Lệnh kiểm tra backend và frontend đều qua
- [ ] Tài liệu đã cập nhật nếu có thay đổi
- [ ] PR vào `master`, đã có người khác duyệt

## 9. Luật bổ sung

Thêm luật mới vào đúng nhóm ở trên với mã tiếp theo, qua PR.

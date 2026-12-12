# PHÂN CÔNG NHIỆM VỤ NHÓM 3 THÀNH VIÊN — DỰ ÁN SPORTCOACH (BTL-32 · CSE122)

- **Đề tài:** SportCoach – Hệ thống hỗ trợ giảng dạy và học tập môn Giáo dục thể chất
- **Học phần:** Phát triển ứng dụng Web cơ bản (CSE122)
- **Công nghệ:** HTML5 ngữ nghĩa, CSS3 + Responsive, JavaScript (DOM/Canvas/SVG/Video), Mock API (`db.json` với JSON Server / LocalStorage)
- **Quy tắc chung:**
  - *Nguyên tắc phạm vi:* Độ đầy đủ của nghiệp vụ > Số lượng giao diện; bao phủ đủ trạng thái (*Đang tải, Rỗng, Thành công, Lỗi, Vô hiệu hóa, Đang chờ, Hoàn thành, Lưu trữ/Đã hủy*).
  - *Quy trình Git:* `task → branch (feature/svX-...) → code → commit (feat:/fix:/style:/refactor:/docs:) → push → PR → review → merge dev → test → merge main`.
  - *Minh chứng OBS:* Mỗi màn hình đã duyệt = **1 video OBS giảng giải** (`SVx-xx-screen-name.mp4`, có mặt + giọng, mở Figma, mở code HTML/CSS/JS, sửa trực tiếp 1 chi tiết nhỏ và commit lên GitHub).
  - *Lưu ý về deadline:* Các mốc thời gian dưới đây là **deadline dự kiến** (tính từ ngày khởi tạo `12/12/2026`, nhóm tự điều chỉnh khớp với lịch nộp chính thức của giảng viên).

---

## BẢNG TỔNG HỢP LỊCH TRÌNH DỰ KIẾN (ROADMAP 3 GIAI ĐOẠN)

| Giai đoạn | Mục tiêu chính | Deadline dự kiến | Người phụ trách chính |
|---|---|---|---|
| **Giai đoạn 1: Khởi tạo & Thiết kế** | Repo GitHub, Trello 5 cột, `screen-list.md`, `db.json`, Figma/Canva (desktop + mobile), CSS & API lõi | **15/12/2026** | Cả nhóm (SV3 repo/docs, SV1 UI kit, SV2 `db.json` & `api.js`) |
| **Giai đoạn 2: Lát cắt dọc theo vai trò** | Hoàn thiện HTML/CSS/JS/Mock API + trạng thái cho toàn bộ 15 màn hình nền tảng & 8 màn hình dùng chung + Mục 11 | **20/12/2026** | SV1 (Khách + HS), SV2 (GV), SV3 (Admin + Shell) |
| **Giai đoạn 3: Tích hợp, Kiểm thử & OBS** | Review PR, merge `dev → main`, kiểm thử đa trình duyệt, `ai-usage-report.md`, quay đủ video OBS | **24/12/2026** | Cả nhóm (SV2 review JS, SV3 kiểm thử & phát hành) |

---

## THÀNH VIÊN 1 (SV1) — KHÁCH + HỌC SINH & DESIGN SYSTEM / RESPONSIVE

- **Vai trò chính:** Khách (3 màn hình), Học sinh (4 màn hình), Nhóm màn hình xác thực dùng chung (4 màn hình).
- **Trách nhiệm chéo toàn dự án:** Hệ thống thiết kế (Figma/Canva UI Kit), `css/style.css`, `css/responsive.css`, đảm bảo Responsive & Accessibility cơ bản toàn hệ thống.

### Checklist công việc (`- [ ]`)
- [ ] **Thiết kế Figma/Canva & CSS nền tảng** *(Dự kiến: 15/12/2026)*
  - [ ] Dựng UI Kit (màu sắc, font, card, table, form, badge trạng thái) và mockup desktop/mobile cho 11 màn hình phụ trách.
  - [ ] Hoàn thiện `css/style.css` (bao gồm trạng thái loading/empty/error/disabled) và `css/responsive.css` (mobile `<= 768px`, tablet `<= 992px`).
- [ ] **Trang chủ & Màn hình xác thực dùng chung** *(Dự kiến: 17/12/2026)*
  - [ ] Hoàn thiện `index.html` (giới thiệu sản phẩm, điều hướng nhanh các vai trò).
  - [ ] Hoàn thiện `pages/login.html` (đăng nhập mock, phân quyền điều hướng theo role, kiểm tra hợp lệ form).
  - [ ] Hoàn thiện `pages/register.html` và `pages/forgot-password.html` (validation đầy đủ + trạng thái thành công/lỗi).
- [ ] **Luồng Vai trò Khách (3 màn hình)** *(Dự kiến: 18/12/2026)*
  - [ ] `pages/visitor-sport-overview.html` (R): Hiển thị môn thể thao từ `sports`, lọc theo trạng thái, xử lý trạng thái tải/rỗng/lỗi.
  - [ ] `pages/visitor-clip-preview.html` (R): Hiển thị các video công khai (`isPublic: true`) từ `moves` kèm trình phát xem thử.
  - [ ] `pages/visitor-sport-feedback.html` (C/R): Form góp ý bài tập có validation, lưu và hiển thị danh sách từ `feedbacks`.
- [ ] **Luồng Vai trò Học sinh & Điểm nhấn Mục 11 (4 màn hình)** *(Dự kiến: 20/12/2026)*
  - [ ] `pages/student-dashboard.html` (R): Tổng quan giáo án tuần, lịch tập, điểm kỹ thuật mới nhất và thông báo.
  - [ ] `pages/student-lesson-view.html` (R):
    - [ ] **Cách 1:** Trình phát video động tác có nút dừng, tua từng bước, chỉnh tốc độ (`0.5x`, `1x`, `1.5x`).
    - [ ] **Cách 2:** Sơ đồ sân tập SVG tương tác hiển thị `fieldZones` kèm tooltip giải thích kỹ thuật.
    - [ ] **Cách 5:** Thẻ flashcard lật ôn lỗi thường gặp (`commonErrors`) & trắc nghiệm nhanh.
  - [ ] `pages/student-training-log.html` (C/R/U):
    - [ ] **Cách 4:** Đồng hồ bấm giờ / hẹn giờ tập luyện (Start / Pause / Reset / Đưa vào form).
    - [ ] Form tạo & cập nhật `trainingLogs` (quãng chạy, số vòng, thời gian) có validation số dương và lời khuyên phản hồi nhanh.
  - [ ] `pages/student-progress.html` (R):
    - [ ] **Cách 3:** Vẽ đồ thị đường/cột tiến độ thể lực theo tuần bằng `<canvas>` (có lọc theo môn & xử lý trạng thái rỗng).
- [ ] **Git PR & Video OBS giảng giải** *(Dự kiến: 24/12/2026)*
  - [ ] Mở Pull Request từng nhánh `feature/sv1-*` vào `dev`, sửa góp ý review từ SV2/SV3.
  - [ ] Quay đủ video OBS giảng giải và đẩy link vào bảng Trello: `SV1-01-visitor-sport-overview.mp4` đến `SV1-07-student-progress.mp4` (+ màn hình dùng chung).

### Yêu cầu đầu ra (Deliverables — SV1)
1. Bộ mockup Figma/Canva + `css/style.css`, `css/responsive.css` chuẩn responsive 3 kích thước màn hình.
2. 11 trang HTML hoạt động trơn tru với `SportCoachAPI`: `index.html`, `login.html`, `register.html`, `forgot-password.html`, 3 trang `visitor-*.html`, 4 trang `student-*.html`.
3. Tối thiểu 4/5 cách truyền đạt kiến thức trực quan (Mục 11) chạy thật bằng JavaScript/Canvas/SVG/Video.
4. Tối thiểu 7–11 video OBS đúng quy chuẩn đặt tên và lịch sử commit/PR sạch trên GitHub.

---

## THÀNH VIÊN 2 (SV2) — GIÁO VIÊN & JAVASCRIPT / MOCK API / REVIEW PR

- **Vai trò chính:** Giáo viên (5 màn hình), Hồ sơ & Thông báo dùng chung (2 màn hình).
- **Trách nhiệm chéo toàn dự án:** Xây dựng `db.json`, `js/api.js`, logic JavaScript dùng chung (`js/main.js`) và **Review Pull Request** cho toàn nhóm.

### Checklist công việc (`- [ ]`)
- [ ] **Mock API & Tầng dữ liệu JS lõi** *(Dự kiến: 15/12/2026)*
  - [ ] Hoàn thiện `db.json` với đầy đủ dữ liệu mẫu thực tế cho 7 entity (`users`, `sports`, `moves`, `lessonPlans`, `trainingLogs`, `skillScores`, `tournaments`) + `feedbacks`.
  - [ ] Kiểm thử `js/api.js` (CRUD `list`, `getById`, `create`, `update`, `remove`) chạy ổn định trên cả JSON Server (`localhost:3000`) và `localStorage` fallback.
  - [ ] Xây dựng các hàm validation dùng chung và tiện ích xử lý ngày/giờ/trạng thái trong `js/main.js` hoặc `js/modules/`.
- [ ] **Thiết kế & Màn hình dùng chung phụ trách** *(Dự kiến: 17/12/2026)*
  - [ ] Mockup Figma/Canva cho 5 màn hình Giáo viên + `profile.html`, `notifications.html`.
  - [ ] `pages/profile.html` (R/U): Xem & chỉnh sửa thông tin cá nhân người dùng hiện tại (`users`).
  - [ ] `pages/notifications.html` (R/U): Danh sách thông báo lịch tập, bài vừa chấm, giải đấu + đánh dấu đã đọc / trạng thái rỗng.
- [ ] **Luồng Vai trò Giáo viên (5 màn hình)** *(Dự kiến: 20/12/2026)*
  - [ ] `pages/teacher-dashboard.html` (R): Thống kê lớp phụ trách, số giáo án, số bài chờ chấm kỹ thuật, lịch giải đấu.
  - [ ] `pages/teacher-move-video.html` (C/R/U/D): Thêm/sửa video động tác, lọc theo môn (`sports`), tìm kiếm, bật/tắt trạng thái vô hiệu hóa (`active`/`disabled`).
  - [ ] `pages/teacher-lesson-plan.html` (C/R/U/D):
    - [ ] Tạo/sửa/lưu trữ/hủy giáo án theo tuần và khối lớp (`lessonPlans`), gắn nhiều `moveIds`.
    - [ ] **Cách 2 (Mục 11):** Cho phép gắn hoặc chỉnh điểm chú thích `fieldZones` trực quan trên sơ đồ sân tập SVG.
  - [ ] `pages/teacher-skill-grading.html` (R/U): Lọc danh sách học sinh (`pending`/`completed`), nhập điểm tư thế/kỹ thuật/thể lực (0–10, có validation), tự tính điểm trung bình và lưu nhận xét vào `skillScores`.
  - [ ] `pages/teacher-tournament.html` (C/R/U): Tạo giải thi đấu mới, cập nhật bảng thành tích xếp hạng lớp (`tournaments`).
- [ ] **Review PR & Video OBS giảng giải** *(Dự kiến: 24/12/2026)*
  - [ ] Review tất cả PR của SV1 và SV3 (kiểm tra lỗi console, validation, xử lý empty/error state, chuẩn gọi `SportCoachAPI`).
  - [ ] Quay đủ video OBS giảng giải và cập nhật link lên Trello: `SV2-01-teacher-dashboard.mp4` đến `SV2-05-teacher-tournament.mp4` (+ `profile`, `notifications`).

### Yêu cầu đầu ra (Deliverables — SV2)
1. File `db.json` chuẩn JSON, `js/api.js` và module validation chạy xuyên suốt cho toàn bộ 24 màn hình.
2. 7 trang HTML hoàn chỉnh: 5 trang `teacher-*.html`, `profile.html`, `notifications.html`.
3. Tính năng soạn giáo án có sơ đồ sân tập SVG tương tác khớp dữ liệu với trang học sinh (`student-lesson-view.html`).
4. Nhật ký review PR trên GitHub + tối thiểu 5–7 video OBS đúng quy chuẩn đặt tên.

---

## THÀNH VIÊN 3 (SV3) — QUẢN TRỊ VIÊN & TÍCH HỢP BỐ CỤC / ĐIỀU HƯỚNG / PHÁT HÀNH

- **Vai trò chính:** Quản trị viên (3 màn hình), Cài đặt & Trang lỗi dùng chung (3 màn hình).
- **Trách nhiệm chéo toàn dự án:** Thiết lập GitHub & Trello, tích hợp bố cục/điều hướng xuyên suốt, đồng bộ 3 Dashboard, kiểm thử đa trình duyệt, tài liệu `docs/` & phát hành `main`.

### Checklist công việc (`- [ ]`)
- [ ] **Khởi tạo Repo, Trello & Khung điều hướng chung** *(Dự kiến: 15/12/2026)*
  - [ ] Tạo repo GitHub (`cse122-sportcoach-teamXX`), thiết lập nhánh `main`, `dev`, quy tắc Conventional Commits và bảo vệ nhánh.
  - [ ] Thiết lập bảng Trello/Jira/Notion 5 cột (`TỒN ĐỌNG → CẦN LÀM → ĐANG LÀM → CHỜ DUYỆT → HOÀN THÀNH`), phân task & deadline cho cả 3 người.
  - [ ] Đồng bộ thanh điều hướng (`#app-header`), footer (`#app-footer`) và luồng chuyển vai trò nhất quán trong `js/main.js` (không gãy link giữa `index.html` và `pages/*.html`).
- [ ] **Màn hình dùng chung hệ thống (3 màn hình)** *(Dự kiến: 17/12/2026)*
  - [ ] `pages/settings.html`: Đổi chế độ Sáng/Tối (`data-theme`), nút khôi phục dữ liệu mẫu `db.json`, cấu hình hiển thị cơ bản.
  - [ ] `pages/403.html` và `pages/404.html`: Giao diện báo lỗi rõ ràng kèm nút quay về trang hợp lệ.
- [ ] **Luồng Vai trò Quản trị viên (3 màn hình)** *(Dự kiến: 20/12/2026)*
  - [ ] `pages/admin-dashboard.html` (R): Thống kê tổng số người dùng, môn thể thao, giáo án, nhật ký; đồng bộ phong cách hiển thị với `student-dashboard.html` và `teacher-dashboard.html`.
  - [ ] `pages/admin-user-management.html` (C/R/U/D): Tạo/sửa tài khoản giáo viên/học sinh, gán khối lớp (`10A1`, `11A2`, `12A1`...), lọc/tìm kiếm và chuyển trạng thái lưu trữ (`archived`).
  - [ ] `pages/admin-sport-config.html` (R/U): Cập nhật số tiết/tuần, thiết bị sân bãi và bật/tắt trạng thái vô hiệu hóa (`active`/`disabled`) cho từng môn trong `sports`.
- [ ] **Tích hợp, Kiểm thử, Tài liệu & Phát hành** *(Dự kiến: 24/12/2026)*
  - [ ] Kiểm thử end-to-end trên Chrome/Edge/Firefox (desktop & mobile): không lỗi JS console, không link 404, kiểm tra đủ các trạng thái empty/loading/error.
  - [ ] Đối chiếu bảng kiểm kê `docs/screen-list.md`, tổng hợp `docs/ai-usage-report.md` và cập nhật `README.md` hoàn chỉnh.
  - [ ] Merge `dev → main` cho bản phát hành cuối cùng trước khi bảo vệ.
  - [ ] Quay đủ video OBS giảng giải: `SV3-01-admin-dashboard.mp4` đến `SV3-03-admin-sport-config.mp4` (+ `settings`, `403`, `404`).

### Yêu cầu đầu ra (Deliverables — SV3)
1. Kho GitHub chuẩn nhánh (`main`/`dev`/`feature/*`), bảng Trello đầy đủ link PR và link video OBS.
2. 6 trang HTML hoàn chỉnh: 3 trang `admin-*.html`, `settings.html`, `403.html`, `404.html`.
3. Bộ tài liệu hoàn thiện: `README.md`, `docs/project-proposal.md`, `docs/screen-list.md`, `docs/team-assignment.md`, `docs/ai-usage-report.md`.
4. Báo cáo kiểm thử tích hợp toàn hệ thống + tối thiểu 3–6 video OBS đúng quy chuẩn đặt tên.

---

## CHECKLIST TỔNG DUYỆT TRƯỚC KHI NỘP & BẢO VỆ (CẢ NHÓM)

- [ ] Toàn bộ 15 màn hình nền tảng + màn hình dùng chung chạy đúng luồng từ `Khách → Học sinh → Giáo viên → Quản trị viên`.
- [ ] Tối thiểu 3 cách truyền đạt kiến thức trực quan (Mục 11) hoạt động mượt mà (Video step-by-step, Sơ đồ sân SVG tooltip, Đồ thị Canvas, Đồng hồ tập + Nhật ký, Flashcard/Quiz).
- [ ] Bảng Trello có đủ mã task, người phụ trách, link PR/commit và link video OBS cho từng màn hình.
- [ ] Mỗi thành viên đều hiểu toàn bộ code phần mình làm và **làm lại trực tiếp được** yêu cầu chỉnh sửa nhanh 5–10 phút (thêm filter, đổi card/table, thêm field + validation, xử lý rỗng, chỉnh responsive).
- [ ] Tài liệu `docs/ai-usage-report.md` khai báo trung thực các công cụ AI đã sử dụng (nếu có).

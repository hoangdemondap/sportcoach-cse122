# Bảng công việc Trello / Jira / Notion — SportCoach

Sử dụng 5 cột chuẩn:
`TỒN ĐỌNG` → `CẦN LÀM` → `ĐANG LÀM` → `CHỜ DUYỆT` → `HOÀN THÀNH`

## Danh sách Task khởi tạo

| Mã Task | Nhóm việc | Tệp / Giao diện | Phụ trách | Nhánh Git gợi ý | Tiêu chí hoàn thành |
|---|---|---|---|---|---|
| `TASK-01` | Khởi tạo & Docs | `README.md`, `docs/*`, repo + Trello | SV3 | `docs/init-repo` | Đủ cấu trúc thư mục, board 5 cột, `screen-list.md` |
| `TASK-02` | Thiết kế UI/UX | `design/figma-link.txt`, Figma/Canva | SV1 (chủ trì) + SV2 + SV3 | `docs/design-system` | Có sitemap, user flow, mockup desktop + mobile cho 15+ màn |
| `TASK-03` | Mock API & JS lõi | `db.json`, `js/api.js`, `js/main.js` | SV2 | `feat/sv2-mock-api` | Đủ 7 entity trong `db.json`, CRUD hoạt động qua JSON Server & LocalStorage |
| `TASK-04` | CSS & Shell chung | `css/style.css`, `css/responsive.css` | SV1 + SV3 | `style/shared-layout` | Navigation theo vai trò, responsive 3 breakpoint, trạng thái loading/empty/error |
| `TASK-05` | Luồng Khách + Auth | `index.html`, `login/register/forgot-password`, `visitor-*` | SV1 | `feature/sv1-visitor-auth` | Đủ CRUD R & C/R, validation form góp ý & đăng nhập |
| `TASK-06` | Màn hình Học sinh (1) | `student-dashboard.html`, `student-lesson-view.html` | SV1 | `feature/sv1-student-lesson` | Video step-by-step (tốc độ/dừng), sơ đồ sân SVG tooltip, flashcard/quiz |
| `TASK-07` | Màn hình Học sinh (2) | `student-training-log.html`, `student-progress.html` | SV1 | `feature/sv1-student-progress` | Đồng hồ tập + form C/R/U nhật ký + đồ thị `<canvas>` theo tuần |
| `TASK-08` | Màn hình Giáo viên (1) | `teacher-dashboard.html`, `teacher-move-video.html`, `teacher-lesson-plan.html` | SV2 | `feature/sv2-teacher-lesson` | CRUD giáo án & video (có lưu trữ/vô hiệu hóa), gắn sơ đồ sân SVG |
| `TASK-09` | Màn hình Giáo viên (2) | `teacher-skill-grading.html`, `teacher-tournament.html`, `profile/notifications` | SV2 | `feature/sv2-teacher-grading` | Chấm điểm (đang chờ/hoàn thành), bảng xếp hạng giải đấu |
| `TASK-10` | Màn hình Quản trị viên | `admin-dashboard.html`, `admin-user-management.html`, `admin-sport-config.html`, `settings/403/404` | SV3 | `feature/sv3-admin-pages` | CRUD tài khoản (lưu trữ), cấu hình môn/sân bãi (vô hiệu hóa) |
| `TASK-11` | Kiểm thử đa trình duyệt | Toàn bộ 24 màn hình | SV3 (chủ trì) + cả nhóm | `fix/integration-qa` | Không lỗi console, không gãy link, đủ trạng thái |
| `TASK-12` | Video OBS & Báo cáo AI | `SV1-*`, `SV2-*`, `SV3-*`, `docs/ai-usage-report.md` | Cả 3 thành viên | `docs/final-obs-report` | Mỗi màn hình đã duyệt có 1 video OBS giải thích + sửa trực tiếp + commit |
| `TASK-13` | (Tùy chọn) Tính năng AI | `student-progress.html` / `teacher-lesson-plan.html` | SV1 / SV2 | `feat/optional-ai` | Có luồng Input → Process → Result → Explain → Accept/Edit/Reject/Save + lỗi |

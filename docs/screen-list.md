# Bảng kiểm kê màn hình (Screen Inventory) — SportCoach

> Nguyên tắc phạm vi: **Độ đầy đủ của nghiệp vụ > Số lượng giao diện**.
> Mỗi màn hình khi đánh dấu `Hoàn thành` cần đủ: Mockup Figma/Canva → HTML ngữ nghĩa → CSS + Responsive → JS tương tác + Validation → Mock API + Trạng thái (loading/empty/error) → Accessibility cơ bản → PR merged `dev` → Video OBS.

## A. 15 Màn hình nền tảng bắt buộc (Mục 08)

| # | Vai trò | Tệp (`pages/...`) | Giao diện | CRUD / Trạng thái | Điểm nhấn Mục 11 | Phụ trách | Trạng thái làm việc | Video OBS |
|---:|---|---|---|---|---|---|---|---|
| 1 | Khách | `visitor-sport-overview.html` | Sport Overview | R (tải/rỗng/lỗi) | — | SV1 | Chưa làm | `SV1-01-visitor-sport-overview.mp4` |
| 2 | Khách | `visitor-clip-preview.html` | Clip Preview | R (tải/rỗng/lỗi) | Video mẫu công khai | SV1 | Chưa làm | `SV1-02-visitor-clip-preview.mp4` |
| 3 | Khách | `visitor-sport-feedback.html` | Sport Feedback | C/R (thành công/lỗi) | — | SV1 | Chưa làm | `SV1-03-visitor-sport-feedback.mp4` |
| 4 | Học sinh | `student-dashboard.html` | Student Dashboard | R (tải/rỗng/lỗi) | Tổng quan lịch & chỉ số | SV1 | Chưa làm | `SV1-04-student-dashboard.mp4` |
| 5 | Học sinh | `student-lesson-view.html` | Lesson View | R (tải/rỗng/lỗi) | **Cách 1** (Video step-by-step), **Cách 2** (SVG tooltip), **Cách 5** (Flashcard/Quiz) | SV1 | Chưa làm | `SV1-05-student-lesson-view.mp4` |
| 6 | Học sinh | `student-training-log.html` | Training Log | C/R/U (hoàn thành/lỗi) | **Cách 4** (Đồng hồ tập + phản hồi nhanh) | SV1 | Chưa làm | `SV1-06-student-training-log.mp4` |
| 7 | Học sinh | `student-progress.html` | Student Progress | R (rỗng/tải/lỗi) | **Cách 3** (Đồ thị `<canvas>`) | SV1 | Chưa làm | `SV1-07-student-progress.mp4` |
| 8 | Giáo viên | `teacher-dashboard.html` | Teacher Dashboard | R (tải/rỗng/lỗi) | Tổng quan lớp & giáo án | SV2 | Chưa làm | `SV2-01-teacher-dashboard.mp4` |
| 9 | Giáo viên | `teacher-lesson-plan.html` | Lesson Plan | C/R/U/D (lưu trữ/đã hủy) | **Cách 2** (Sơ đồ sân SVG tương tác) | SV2 | Chưa làm | `SV2-02-teacher-lesson-plan.mp4` |
| 10 | Giáo viên | `teacher-move-video.html` | Move Video | C/R/U/D (vô hiệu hóa) | Thư viện video động tác | SV2 | Chưa làm | `SV2-03-teacher-move-video.mp4` |
| 11 | Giáo viên | `teacher-skill-grading.html` | Skill Grading | R/U (đang chờ/hoàn thành) | Chấm điểm & nhận xét | SV2 | Chưa làm | `SV2-04-teacher-skill-grading.mp4` |
| 12 | Giáo viên | `teacher-tournament.html` | Tournament | C/R/U (đang chờ/hoàn thành) | Thi đấu & xếp hạng lớp | SV2 | Chưa làm | `SV2-05-teacher-tournament.mp4` |
| 13 | Quản trị viên | `admin-dashboard.html` | Admin Dashboard | R (tải/rỗng/lỗi) | Tổng quan hệ thống | SV3 | Chưa làm | `SV3-01-admin-dashboard.mp4` |
| 14 | Quản trị viên | `admin-user-management.html` | User Management | C/R/U/D (lưu trữ) | — | SV3 | Chưa làm | `SV3-02-admin-user-management.mp4` |
| 15 | Quản trị viên | `admin-sport-config.html` | Sport Config | R/U (vô hiệu hóa) | — | SV3 | Chưa làm | `SV3-03-admin-sport-config.mp4` |

## B. Màn hình dùng chung (Shared Screens)

| # | Tệp | Giao diện | Chức năng chính | Phụ trách | Trạng thái |
|---:|---|---|---|---|---|
| 16 | `index.html` (root) | Landing / Role Entry | Điều hướng nhanh vào các vai trò & giới thiệu SportCoach | SV1 | Khởi tạo khung |
| 17 | `pages/login.html` | Login | Đăng nhập chọn vai trò mẫu hoặc tài khoản từ `db.json` | SV1 | Khởi tạo khung |
| 18 | `pages/register.html` | Register | Đăng ký tài khoản học sinh/giáo viên (validation) | SV1 | Khởi tạo khung |
| 19 | `pages/forgot-password.html` | Forgot Password | Khôi phục mật khẩu (mô phỏng trạng thái gửi/lỗi) | SV1 | Khởi tạo khung |
| 20 | `pages/profile.html` | Profile | Xem/cập nhật thông tin cá nhân & khối lớp | SV2 | Khởi tạo khung |
| 21 | `pages/notifications.html` | Notifications | Danh sách thông báo lịch tập, điểm kỹ thuật, giải đấu | SV2 | Khởi tạo khung |
| 22 | `pages/settings.html` | Settings | Tùy chọn hiển thị (chế độ sáng/tối, cỡ chữ, thông báo) | SV3 | Khởi tạo khung |
| 23 | `pages/403.html` | Forbidden (403) | Thông báo không đủ quyền truy cập vai trò | SV3 | Khởi tạo khung |
| 24 | `pages/404.html` | Not Found (404) | Thông báo trang không tồn tại + nút về trang chủ | SV3 | Khởi tạo khung |

# Phân công nhiệm vụ nhóm 3 thành viên — SportCoach

## 1. Bảng phân công tổng quát

| Thành viên | Vai trò chính | Màn hình phụ trách | Trách nhiệm chéo toàn dự án | Lát cắt dọc bắt buộc |
|---|---|---|---|---|
| **SV1** | Khách + Học sinh | `visitor-*` (3), `student-*` (4), `index`, `login`, `register`, `forgot-password` | Hệ thống thiết kế (Figma/Canva), CSS tokens, **Responsive** & Accessibility | Khách xem môn → Học sinh đăng nhập → Học giáo án (Video/SVG/Flashcard) → Ghi nhật ký (Đồng hồ) → Xem đồ thị Canvas |
| **SV2** | Giáo viên | `teacher-*` (5), `profile`, `notifications` | **JavaScript / Dữ liệu / Mock API** (`db.json`, `js/api.js`, `js/main.js`), **Review PR** | Giáo viên quản lý video động tác → Soạn giáo án (gắn video + sơ đồ sân SVG) → Chấm điểm kỹ thuật → Tổ chức thi đấu |
| **SV3** | Quản trị viên + Tích hợp | `admin-*` (3), `settings`, `403`, `404` | **Tích hợp bố cục, điều hướng, dashboard**, nhất quán toàn dự án, quản lý Trello/Docs & phát hành `main` | Quản trị viên tạo/gán lớp người dùng → Cấu hình môn thể thao/sân bãi → Kiểm thử tích hợp toàn hệ thống |

## 2. Định nghĩa hoàn thành (Definition of Done) cho từng màn hình
1. Có bản mô phỏng Figma/Canva (desktop + mobile).
2. HTML5 ngữ nghĩa (`header`, `nav`, `main`, `section`, `footer`, label cho form).
3. CSS hoàn chỉnh + Responsive (`style.css` + `responsive.css`).
4. Tương tác JavaScript thực tế + kiểm tra hợp lệ biểu mẫu (validation).
5. Đọc/ghi dữ liệu từ Mock API (`js/api.js`) + đủ trạng thái: **Đang tải (loading), Rỗng (empty), Thành công, Lỗi (error)** và trạng thái nghiệp vụ phù hợp.
6. Accessibility cơ bản (`alt`, `aria-label`, tương phản màu, thao tác bàn phím).
7. Pull Request đã được thành viên khác review và merge vào `dev`.
8. Quay video OBS giảng giải (`SVx-xx-screen-name.mp4`) + tự tin thực hiện thay đổi nhỏ 5–10 phút khi bảo vệ.

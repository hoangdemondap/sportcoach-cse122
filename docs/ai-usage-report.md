# Khai báo sử dụng công cụ AI (AI Usage Disclosure)

> **Nguyên tắc:** Không nộp kết quả AI khi chưa hiểu rõ. Mọi thành viên phải tự kiểm chứng, chỉnh sửa và giải thích được từng dòng HTML/CSS/JS trong video OBS và khi bảo vệ.

## 1. Bảng nhật ký sử dụng AI

| STT | Thành viên | Công cụ AI | Mục đích / Prompt chính | Phần AI hỗ trợ sinh | Phần tự chỉnh sửa & kiểm chứng | Điều học được |
|---:|---|---|---|---|---|---|
| 1 | SV1 | ... | ... | ... | ... | ... |
| 2 | SV2 | ... | ... | ... | ... | ... |
| 3 | SV3 | ... | ... | ... | ... | ... |

## 2. Phân biệt tính năng Mock vs Thật
- **Dữ liệu:** Lưu trữ qua JSON Server (`db.json`) và `localStorage` trên trình duyệt (mock API, không có database server thật).
- **Xác thực người dùng:** Mô phỏng đăng nhập/phân quyền trên Frontend để chuyển nhanh giữa 4 vai trò (Khách, Học sinh, Giáo viên, Quản trị viên).
- **Tính năng AI (nếu triển khai mục 12):** ... *(ghi rõ dùng rule-based JS trên dữ liệu JSON hay gọi API LLM thật, và cách xử lý khi AI thất bại).*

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

## 3. Tài nguyên (media) do AI tạo
| File | Nội dung | Cách tạo | Ghi chú |
|---|---|---|---|
| `assets/videos/chay-xuat-phat.mp4` (45s) | Xuất phát thấp & chạy tăng tốc | Hoạt hình người que vẽ bằng `<canvas>` do Claude (AI) viết, ghi ra MP4 bằng MediaRecorder của trình duyệt | **Hình minh họa**, không phải người thật. Tư thế vẽ theo mô tả kỹ thuật trong `db.json` (`keyPoints`). |
| `assets/videos/da-long-ban-chan.mp4` (38s) | Đá bóng bằng lòng bàn chân | Như trên | Có khung "nhìn từ trên xuống" minh họa vị trí chân trụ và mũi chân. |
| `assets/videos/dap-chan-boi-ech.mp4` (52s) | Đạp chân bơi ếch | Như trên | Chỉ minh họa động tác chân. |
| `assets/videos/khoi-dong-8-nhip.mp4` (60s) | Khởi động khớp 8 nhịp | Như trên | Có bảng đếm nhịp 2×8. |

Nên thay bằng video quay thật khi có: chép đè **đúng tên file**, không cần sửa code.

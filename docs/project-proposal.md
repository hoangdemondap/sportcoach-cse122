# Đề xuất dự án: SportCoach (BTL-32 · CSE122)

## 1. Lĩnh vực & Ngữ cảnh
- **Lĩnh vực:** Giáo dục phổ thông / Giảng dạy Giáo dục thể chất (thể dục thể thao, rèn luyện thể lực).
- **Ngữ cảnh:** Thời gian thực hành trên lớp hạn chế; giáo án thường viết giấy, video và sơ đồ động tác nằm rải rác; học sinh ít có kênh ôn tập giữa các buổi và khó thấy tiến bộ; giáo viên chấm điểm theo quan sát kinh nghiệm nên khó theo dõi khách quan diễn tiến thể lực từng em.

## 2. Phát biểu vấn đề
- **P1:** Học sinh không có kênh ôn lại động tác (chạy, bơi, bóng đá, thể dục nhịp điệu) giữa các buổi lên lớp.
- **P2:** Giáo án, video động tác và sơ đồ sân tập nằm rải rác ở nhiều file, khó quản lý theo từng lớp, từng tuần.
- **P3:** Giáo viên chấm điểm kỹ thuật dựa trên quan sát kinh nghiệm, thiếu khách quan và khó theo dõi diễn tiến của học sinh.
- **P4:** Học sinh không có nhật ký luyện tập để tự theo dõi thể lực (quãng chạy, số vòng, thời gian) và chưa được gợi ý bài tập phù hợp năng lực.

## 3. Mục tiêu
- **O1:** Biến bài toán dạy-học Giáo dục thể chất thành sản phẩm Frontend có hành trình người dùng rõ ràng.
- **O2:** Thiết kế đầy đủ giao diện cho 4 vai trò (Khách, Học sinh, Giáo viên, Quản trị viên), mỗi vai trò tối thiểu 3 màn hình và đủ luồng nghiệp vụ end-to-end.
- **O3:** Thể hiện CRUD và trạng thái nghiệp vụ phù hợp (Đang tải, Rỗng, Thành công, Lỗi, Vô hiệu hóa, Đang chờ, Bị từ chối, Hoàn thành, Đã hủy/Lưu trữ).
- **O4:** Sử dụng JavaScript/DOM cho video động tác, đồ thị tiến độ thể lực vẽ bằng `<canvas>`, đồng hồ/hẹn giờ tập, bộ đếm và kiểm tra hợp lệ.
- **O5:** Dữ liệu qua Mock API (`db.json` với JSON Server / LocalStorage).
- **O6:** Tích hợp tối thiểu 3 cách truyền đạt kiến thức trực quan (Mục 11).
- **O7:** Quản lý làm việc nhóm bằng Trello/Jira/Notion và Git/GitHub theo nhánh + PR.

## 4. Điểm nhấn truyền đạt kiến thức trực quan (Mục 11)
1. **Cách 1 — Video động tác có điều khiển từng bước (`student-lesson-view.html`):** Dừng, tua, chỉnh tốc độ phát (0.5x, 1x, 1.5x).
2. **Cách 2 — Sơ đồ sân tập SVG tương tác có tooltip (`student-lesson-view.html`, `teacher-lesson-plan.html`):** Chú thích vị trí đứng, đường chạy, khu vực kỹ thuật.
3. **Cách 3 — Đồ thị tiến độ thể lực bằng `<canvas>` (`student-progress.html`):** Biểu đồ đường/cột quãng chạy, số vòng, thời gian theo tuần.
4. **Cách 4 — Đồng hồ tập + Nhật ký phản hồi nhanh (`student-training-log.html`):** Bấm giờ trực tiếp, validation số liệu, gợi ý nhanh sau buổi tập.
5. **Cách 5 — Flashcard kỹ thuật & Trắc nghiệm nhanh (`student-lesson-view.html`):** Lật thẻ ôn thứ tự động tác, biên độ và lỗi thường gặp.

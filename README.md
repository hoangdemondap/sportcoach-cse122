# SportCoach — Hệ thống hỗ trợ giảng dạy và học tập môn Giáo dục thể chất (BTL-32 · CSE122)

Dự án Web Frontend nhiều vai trò cho môn **Phát triển ứng dụng Web cơ bản (CSE122)**, sử dụng dữ liệu **Mock API** (`db.json` với JSON Server / LocalStorage fallback).

## 1. Thành viên nhóm (3 sinh viên)
- **SV1:** Khách + Học sinh | Trách nhiệm chéo: Design system, giao diện dùng chung, Responsive & Accessibility
- **SV2:** Giáo viên | Trách nhiệm chéo: JavaScript, dữ liệu `db.json`, `js/api.js`, Review PR
- **SV3:** Quản trị viên + Tích hợp bố cục, điều hướng, dashboard | Trách nhiệm chéo: Nhất quán toàn dự án, Trello/Docs, Phát hành

## 2. Cấu trúc thư mục
```text
sportcoach-cse122/
├── index.html                  # Trang chủ điều hướng nhanh
├── db.json                     # Mock API (JSON Server) cho 7 entity
├── README.md
├── docs/
│   ├── project-proposal.md     # Đề xuất dự án (Ngữ cảnh, Vấn đề, Mục tiêu)
│   ├── screen-list.md          # Bảng kiểm kê màn hình (Screen Inventory)
│   ├── team-assignment.md      # Phân công chi tiết 3 thành viên
│   ├── trello-checklist.md     # Bảng task mẫu Trello/Jira/Notion
│   └── ai-usage-report.md      # Khai báo sử dụng AI (AI Usage Disclosure)
├── design/
│   ├── figma-link.txt          # Link Figma/Canva của nhóm
│   └── mockups/.gitkeep
├── assets/
│   ├── images/.gitkeep
│   ├── icons/.gitkeep
│   ├── videos/.gitkeep
│   └── data/.gitkeep
├── css/
│   ├── style.css               # Design tokens, layout & components dùng chung
│   └── responsive.css          # Quy tắc Responsive (Desktop/Tablet/Mobile)
├── js/
│   ├── api.js                  # Wrapper gọi JSON Server + LocalStorage fallback
│   ├── main.js                 # Navigation, auth mock, toast, validation, states
│   └── modules/.gitkeep        # JS module riêng theo từng màn hình
└── pages/                      # 15 màn hình nền tảng + 8 màn hình dùng chung
```

## 3. Cách chạy nhanh ở máy local
### Cách 1: Chạy kèm JSON Server (khuyên dùng)
1. Cài đặt JSON Server (nếu chưa có):
   ```bash
   npm install -g json-server
   ```
2. Chạy Mock API từ thư mục gốc dự án:
   ```bash
   json-server --watch db.json --port 3000
   ```
3. Mở `index.html` bằng Live Server (VS Code) hoặc bất kỳ static server nào.
   *(Nếu không bật JSON Server, `js/api.js` tự động fallback sang dữ liệu cục bộ trên `localStorage` để giao diện vẫn hoạt động.)*

## 4. Quy trình Git & OBS
- Nhánh chính: `main` (phát hành) ← `dev` (tích hợp) ← `feature/svX-<ten-man-hinh>`
- Commit theo Conventional Commits: `feat:`, `fix:`, `style:`, `refactor:`, `docs:`
- Tên file video OBS: `SV1-01-screen-name.mp4`, `SV2-01-screen-name.mp4`, `SV3-01-screen-name.mp4`

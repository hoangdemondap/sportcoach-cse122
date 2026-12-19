/**
 * SportCoach Shared UI & Navigation Helpers (SV2 + SV3)
 *
 * File này chạy trên MỌI trang. Nhiệm vụ:
 * 1. Áp dụng cài đặt đã lưu (giao diện Sáng/Tối, cỡ chữ).
 * 2. Bảo vệ trang theo vai trò (đọc <body data-role="...">):
 *    - trang student/teacher/admin: chưa đăng nhập → login.html; sai vai trò → 403.html
 *    - trang cần đăng nhập nhưng không riêng vai trò (Hồ sơ, Thông báo) → chưa đăng nhập thì về login.html
 * 3. Vẽ header (menu theo vai trò, avatar + Đăng xuất) và footer dùng chung.
 * 4. Cung cấp tiện ích cho các trang: showToast, renderState, getSessionUser...
 *
 * Tên các hàm trong window.SportCoachUI được giữ nguyên vì nhiều trang đang dùng.
 */
(function (global) {
  const SESSION_KEY = "sportcoach_current_user";
  const THEME_KEY = "sportcoach_theme";
  const FONT_KEY = "sportcoach_font_size";

  const ROLE_MENUS = {
    visitor: [
      { label: "Giới thiệu môn", href: "visitor-sport-overview.html" },
      { label: "Xem thử clip", href: "visitor-clip-preview.html" },
      { label: "Góp ý bài tập", href: "visitor-sport-feedback.html" },
    ],
    student: [
      { label: "Tổng quan HS", href: "student-dashboard.html" },
      { label: "Học giáo án", href: "student-lesson-view.html" },
      { label: "Nhật ký tập", href: "student-training-log.html" },
      { label: "Tiến độ thể lực", href: "student-progress.html" },
    ],
    teacher: [
      { label: "Tổng quan GV", href: "teacher-dashboard.html" },
      { label: "Soạn giáo án", href: "teacher-lesson-plan.html" },
      { label: "Video động tác", href: "teacher-move-video.html" },
      { label: "Chấm kỹ thuật", href: "teacher-skill-grading.html" },
      { label: "Giải thi đấu", href: "teacher-tournament.html" },
    ],
    admin: [
      { label: "Tổng quan QT", href: "admin-dashboard.html" },
      { label: "Người dùng", href: "admin-user-management.html" },
      { label: "Cấu hình môn", href: "admin-sport-config.html" },
    ],
  };

  // Tên hiển thị của từng vai trò
  const ROLE_LABELS = { visitor: "Khách", student: "Học sinh", teacher: "Giáo viên", admin: "Quản trị viên" };

  // Trang dùng chung nhưng bắt buộc đăng nhập (không gắn data-role riêng)
  const LOGIN_REQUIRED_PAGES = ["profile.html", "notifications.html"];

  // ---------- Đường dẫn ----------
  function isInPagesFolder() {
    return window.location.pathname.includes("/pages/");
  }

  /** Tiền tố để trỏ tới file trong thư mục pages/ (đang ở pages/ → "./", ở gốc → "./pages/") */
  function getPrefix() {
    return isInPagesFolder() ? "./" : "./pages/";
  }

  /** Tiền tố để trỏ tới file ở thư mục gốc (index.html) */
  function getRootPrefix() {
    return isInPagesFolder() ? "../" : "./";
  }

  function currentFileName() {
    return window.location.pathname.split("/").pop() || "index.html";
  }

  /** Trang bảng điều khiển của từng vai trò (khách → trang giới thiệu môn) */
  function dashboardUrl(role) {
    const map = {
      student: "student-dashboard.html",
      teacher: "teacher-dashboard.html",
      admin: "admin-dashboard.html",
    };
    return getPrefix() + (map[role] || "visitor-sport-overview.html");
  }

  // ---------- Phiên đăng nhập ----------
  function getSessionUser() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : { name: "Khách", role: "visitor" };
    } catch (_) {
      return { name: "Khách", role: "visitor" };
    }
  }

  function setSessionUser(user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  }

  /** Đã đăng nhập khi phiên có vai trò khác "visitor" */
  function isLoggedIn() {
    const user = getSessionUser();
    return Boolean(user && user.role && user.role !== "visitor");
  }

  /** Đăng xuất: xoá phiên rồi về trang chủ */
  function logout() {
    localStorage.removeItem(SESSION_KEY);
    window.location.href = `${getRootPrefix()}index.html`;
  }

  // ---------- Cài đặt hiển thị ----------
  function applySavedTheme() {
    const theme = localStorage.getItem(THEME_KEY) || "light";
    document.documentElement.setAttribute("data-theme", theme);
    // Cỡ chữ gốc (px): settings.html lưu giá trị 14–20, mặc định 16
    const fontSize = Number(localStorage.getItem(FONT_KEY));
    if (fontSize >= 12 && fontSize <= 24) {
      document.documentElement.style.fontSize = `${fontSize}px`;
    }
  }

  // ---------- Bảo vệ trang theo vai trò ----------
  /**
   * Trả về true nếu được phép ở lại trang; false nếu đã chuyển hướng đi chỗ khác.
   * Vai trò yêu cầu đọc từ <body data-role="student|teacher|admin|visitor">.
   */
  function guardPage() {
    const requiredRole = document.body.getAttribute("data-role");
    const user = getSessionUser();
    const file = currentFileName();

    // Trang Khách (hoặc không ghi vai trò): ai cũng xem được, trừ trang bắt buộc đăng nhập
    if (!requiredRole || requiredRole === "visitor") {
      if (LOGIN_REQUIRED_PAGES.includes(file) && !isLoggedIn()) {
        window.location.replace(`${getPrefix()}login.html`);
        return false;
      }
      return true;
    }

    if (!isLoggedIn()) {
      window.location.replace(`${getPrefix()}login.html`);
      return false;
    }
    if (user.role !== requiredRole) {
      window.location.replace(`${getPrefix()}403.html`);
      return false;
    }
    return true;
  }

  // ---------- Header & Footer ----------
  /** Chữ cái đầu của 2 từ cuối trong tên: "Nguyễn Minh Anh" → "MA" */
  function initials(name) {
    const words = String(name || "?").trim().split(/\s+/);
    return words.slice(-2).map((w) => w[0]).join("").toUpperCase();
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text == null ? "" : String(text);
    return div.innerHTML;
  }

  function renderHeader() {
    const header = document.getElementById("app-header");
    if (!header) return;

    const user = getSessionUser();
    const loggedIn = isLoggedIn();
    const role = loggedIn ? user.role : "visitor";
    const links = ROLE_MENUS[role] || ROLE_MENUS.visitor;
    const prefix = getPrefix();
    const rootPrefix = getRootPrefix();
    const file = currentFileName();

    const navLink = (href, label) =>
      `<a class="nav-link ${file === href ? "active" : ""}" href="${prefix}${href}"${file === href ? ' aria-current="page"' : ""}>${label}</a>`;

    // Mục chung: chỉ hiện Thông báo/Hồ sơ khi đã đăng nhập
    const commonLinks = loggedIn
      ? navLink("notifications.html", "Thông báo") + navLink("profile.html", "Hồ sơ") + navLink("settings.html", "Cài đặt")
      : navLink("settings.html", "Cài đặt");

    // Góc phải: đã đăng nhập → avatar + tên + Đăng xuất; khách → nút Đăng nhập
    const account = loggedIn
      ? `<span class="header-user">
           <a class="avatar" href="${prefix}profile.html" title="${escapeHtml(user.name)} · ${ROLE_LABELS[role] || ""}"
              aria-label="Hồ sơ của ${escapeHtml(user.name)} (${ROLE_LABELS[role] || ""})">${escapeHtml(initials(user.name))}</a>
           <button class="btn btn-sm" type="button" data-action="logout">Đăng xuất</button>
         </span>`
      : `<a class="btn btn-primary btn-sm" href="${prefix}login.html">Đăng nhập</a>`;

    header.innerHTML = `
      <div class="container header-inner">
        <a class="brand" href="${loggedIn ? dashboardUrl(role) : `${rootPrefix}index.html`}">
          <span class="brand-badge">BTL-32</span>
          <span>SportCoach</span>
        </a>
        <nav class="main-nav" aria-label="Điều hướng chính">
          ${links.map((item) => navLink(item.href, item.label)).join("")}
          ${commonLinks}
        </nav>
        ${account}
      </div>
    `;

    const logoutBtn = header.querySelector('[data-action="logout"]');
    if (logoutBtn) logoutBtn.addEventListener("click", logout);
  }

  function renderFooter() {
    const footer = document.getElementById("app-footer");
    if (!footer) return;
    const rootPrefix = getRootPrefix();
    const prefix = getPrefix();
    footer.innerHTML = `
      <div class="container footer-inner">
        <span>SportCoach — BTL-32 CSE122 · Hệ thống hỗ trợ giảng dạy và học tập môn Giáo dục thể chất (Mock API Frontend).</span>
        <nav aria-label="Liên kết cuối trang">
          <a href="${rootPrefix}index.html">Trang chủ</a>
          <a href="${prefix}visitor-sport-overview.html">Môn thể thao</a>
          <a href="${prefix}settings.html">Cài đặt</a>
        </nav>
      </div>
    `;
  }

  // ---------- Tiện ích cho các trang ----------
  function showToast(message) {
    let container = document.querySelector(".toast-container");
    if (!container) {
      container = document.createElement("div");
      container.className = "toast-container";
      container.setAttribute("aria-live", "polite");
      document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  }

  /**
   * Vẽ ô trạng thái vào el. type: "loading" | "empty" | "error" | "success".
   * Class "state-box <type>" lấy kiểu sẵn trong css/style.css (vòng xoay, biểu tượng rỗng, màu lỗi...).
   */
  function renderState(el, type, message) {
    if (!el) return;
    const role = type === "error" ? "alert" : "status";
    el.innerHTML = `<div class="state-box ${type || ""}" role="${role}">${message}</div>`;
  }

  // ---------- Khởi động trên mọi trang ----------
  applySavedTheme(); // chạy ngay để tránh nháy màu khi tải trang

  document.addEventListener("DOMContentLoaded", () => {
    if (!guardPage()) return; // đang chuyển hướng thì không vẽ gì thêm
    renderHeader();
    renderFooter();
  });

  global.SportCoachUI = {
    getSessionUser,
    setSessionUser,
    showToast,
    renderState,
    ROLE_MENUS,
    // Thêm mới (SV3):
    ROLE_LABELS,
    isLoggedIn,
    logout,
    dashboardUrl,
    applySavedTheme,
  };
})(window);

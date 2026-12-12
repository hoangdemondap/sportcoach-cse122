/**
 * SportCoach Shared UI & Navigation Helpers (SV2 + SV3)
 */
(function (global) {
  const SESSION_KEY = "sportcoach_current_user";
  const THEME_KEY = "sportcoach_theme";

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

  function getPrefix() {
    return window.location.pathname.includes("/pages/") ? "./" : "./pages/";
  }

  function getRootPrefix() {
    return window.location.pathname.includes("/pages/") ? "../" : "./";
  }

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

  function applySavedTheme() {
    const theme = localStorage.getItem(THEME_KEY) || "light";
    document.documentElement.setAttribute("data-theme", theme);
  }

  function renderHeader(activeRole) {
    const header = document.getElementById("app-header");
    if (!header) return;

    const user = getSessionUser();
    const role = activeRole || user.role || "visitor";
    const links = ROLE_MENUS[role] || ROLE_MENUS.visitor;
    const prefix = getPrefix();
    const rootPrefix = getRootPrefix();
    const currentFile = window.location.pathname.split("/").pop();

    header.innerHTML = `
      <div class="container header-inner">
        <a class="brand" href="${rootPrefix}index.html">
          <span class="brand-badge">BTL-32</span>
          <span>SportCoach</span>
        </a>
        <nav class="main-nav" aria-label="Điều hướng chính">
          ${links
            .map(
              (item) =>
                `<a class="nav-link ${currentFile === item.href ? "active" : ""}" href="${prefix}${item.href}">${item.label}</a>`
            )
            .join("")}
          <a class="nav-link ${currentFile === "notifications.html" ? "active" : ""}" href="${prefix}notifications.html">Thông báo</a>
          <a class="nav-link ${currentFile === "profile.html" ? "active" : ""}" href="${prefix}profile.html">Hồ sơ</a>
          <a class="nav-link ${currentFile === "settings.html" ? "active" : ""}" href="${prefix}settings.html">Cài đặt</a>
          <a class="btn" href="${prefix}login.html">Đăng nhập (${user.name})</a>
        </nav>
      </div>
    `;
  }

  function renderFooter() {
    const footer = document.getElementById("app-footer");
    if (!footer) return;
    footer.innerHTML = `
      <div class="container">
        SportCoach — BTL-32 CSE122 · Hệ thống hỗ trợ giảng dạy và học tập môn Giáo dục thể chất (Mock API Frontend).
      </div>
    `;
  }

  function showToast(message) {
    let container = document.querySelector(".toast-container");
    if (!container) {
      container = document.createElement("div");
      container.className = "toast-container";
      document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  }

  function renderState(el, type, message) {
    if (!el) return;
    const cls = type === "error" ? "state-box error" : "state-box";
    el.innerHTML = `<div class="${cls}">${message}</div>`;
  }

  document.addEventListener("DOMContentLoaded", () => {
    applySavedTheme();
    const bodyRole = document.body.getAttribute("data-role");
    renderHeader(bodyRole);
    renderFooter();
  });

  global.SportCoachUI = {
    getSessionUser,
    setSessionUser,
    showToast,
    renderState,
    ROLE_MENUS,
  };
})(window);

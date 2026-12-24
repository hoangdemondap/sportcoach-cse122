/**
 * SportCoach — Hàm dùng chung cho 3 màn Quản trị viên (SV3)
 * Dùng ở: admin-dashboard, admin-user-management, admin-sport-config.
 * Gắn vào window.SportCoachAdmin.
 *
 * Gồm: tên hiển thị vai trò/trạng thái, định dạng ngày, avatar chữ cái
 * và hộp thoại xác nhận confirmDialog() (dùng lớp .modal có sẵn trong style.css).
 */
(function (global) {
  const ROLE_NAMES = { student: "Học sinh", teacher: "Giáo viên", admin: "Quản trị viên" };

  // Trạng thái tài khoản → [chữ hiển thị, class badge]
  const USER_STATUS = {
    active: ["Hoạt động", "badge-success"],
    pending: ["Chờ duyệt", "badge-warning"],
    rejected: ["Bị từ chối", "badge-danger"],
    archived: ["Lưu trữ", "badge-neutral"],
  };

  // Màu avatar theo chữ cái đầu để các tài khoản dễ phân biệt
  const AVATAR_COLORS = ["#0369a1", "#15803d", "#c2410c", "#7c3aed", "#be123c", "#0f766e"];

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text == null ? "" : String(text);
    return div.innerHTML;
  }

  /** "Nguyễn Minh Anh" → "MA" */
  function initials(name) {
    const words = String(name || "?").trim().split(/\s+/);
    return words.slice(-2).map((w) => w[0]).join("").toUpperCase();
  }

  function avatar(name) {
    const color = AVATAR_COLORS[(String(name).charCodeAt(0) || 0) % AVATAR_COLORS.length];
    return `<span class="avatar" style="background:${color}" aria-hidden="true">${escapeHtml(initials(name))}</span>`;
  }

  /** ISO → "16/12/2026" */
  function formatDate(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
  }

  function timeAgo(iso) {
    const diff = Date.now() - new Date(iso).getTime();
    if (!(diff >= 0)) return formatDate(iso);
    const minutes = Math.floor(diff / 60000);
    if (minutes < 60) return `${Math.max(1, minutes)} phút trước`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} giờ trước`;
    const days = Math.floor(hours / 24);
    return days === 1 ? "Hôm qua" : `${days} ngày trước`;
  }

  function statusBadge(status) {
    const [label, cls] = USER_STATUS[status] || [status || "—", "badge-neutral"];
    return `<span class="badge ${cls}">${escapeHtml(label)}</span>`;
  }

  /**
   * Hộp thoại xác nhận. Trả về Promise<boolean> (true = người dùng bấm nút xác nhận).
   * opts: { title, html, confirmText, tone: "danger" | "accent" | "primary" }
   * Phím Esc hoặc bấm ra ngoài = Huỷ. Đóng xong trả focus về nút đã mở hộp thoại.
   */
  function confirmDialog(opts) {
    return new Promise((resolve) => {
      const opener = document.activeElement;
      const backdrop = document.createElement("div");
      backdrop.className = "modal-backdrop";
      backdrop.innerHTML = `
        <div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="cd-title" aria-describedby="cd-desc">
          <h2 class="card-title" id="cd-title">${escapeHtml(opts.title)}</h2>
          <p class="text-muted" id="cd-desc">${opts.html || ""}</p>
          <div class="modal-actions">
            <button class="btn" type="button" data-answer="no">Huỷ</button>
            <button class="btn btn-${opts.tone || "primary"}" type="button" data-answer="yes">${escapeHtml(opts.confirmText || "Đồng ý")}</button>
          </div>
        </div>`;
      document.body.appendChild(backdrop);
      const buttons = [...backdrop.querySelectorAll("[data-answer]")];

      function close(answer) {
        document.removeEventListener("keydown", onKey);
        backdrop.remove();
        if (opener && opener.focus) opener.focus();
        resolve(answer);
      }
      function onKey(e) {
        if (e.key === "Escape") close(false);
        // Giữ phím Tab chỉ chạy giữa 2 nút trong hộp thoại
        if (e.key === "Tab") {
          e.preventDefault();
          const i = buttons.indexOf(document.activeElement);
          buttons[(i + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
        }
      }
      buttons.forEach((b) => b.addEventListener("click", () => close(b.dataset.answer === "yes")));
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) close(false);
      });
      document.addEventListener("keydown", onKey);
      buttons[0].focus(); // focus nút Huỷ trước cho an toàn
    });
  }

  global.SportCoachAdmin = {
    ROLE_NAMES,
    USER_STATUS,
    escapeHtml,
    initials,
    avatar,
    formatDate,
    timeAgo,
    statusBadge,
    confirmDialog,
  };
})(window);

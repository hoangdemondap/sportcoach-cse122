/** SV2 — profile (R/U, dùng chung): xem và sửa tên, email của người đang đăng nhập. */
(function () {
  const T = SportCoachTeacher;
  const API = SportCoachAPI;
  const UI = SportCoachUI;
  const FORM = SportCoachForm;
  const esc = T.esc;
  const card = document.getElementById("pf-card");

  function initials(name) {
    return String(name || "?").trim().split(/\s+/).slice(-2).map((w) => w[0]).join("").toUpperCase();
  }

  function render(user) {
    card.innerHTML = `<form id="pf-form" novalidate>
      <div class="chip-group" style="margin-bottom:1rem"><span class="badge badge-info">${esc(UI.ROLE_LABELS[user.role] || user.role)}</span>${user.status ? T.badge(user.status) : ""}</div>
      <div class="profile-grid">${T.field({ id: "pf-name", label: "Họ và tên", value: user.name, attrs: 'autocomplete="name"' })}${T.field({ id: "pf-email", label: "Email", type: "email", value: user.email, attrs: 'autocomplete="email"' })}
      ${T.field({ id: "pf-grade", label: user.role === "student" ? "Lớp" : "Phụ trách", value: user.grade, attrs: "readonly" })}${T.field({ id: "pf-created", label: "Ngày tạo tài khoản", value: T.formatDate(user.createdAt), attrs: "readonly" })}</div>
      <div class="modal-actions" style="justify-content:flex-start"><button class="btn btn-primary" type="submit">Lưu thay đổi</button><button class="btn" type="button" id="pf-undo">Hoàn tác</button></div></form>`;
    document.getElementById("pf-undo").addEventListener("click", () => render(user));
    document.getElementById("pf-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const nameEl = document.getElementById("pf-name");
      const mailEl = document.getElementById("pf-email");
      if (!FORM.validate([
        { input: nameEl, check: (x) => (x.length < 2 || x.length > 60 ? "Họ tên từ 2 đến 60 ký tự." : "") },
        { input: mailEl, check: (x) => (FORM.isValidEmail(x) ? "" : "Email chưa đúng định dạng.") },
      ])) return;
      const btn = e.target.querySelector("[type=submit]");
      FORM.setLoading(btn, true);
      try {
        const all = await API.list("users");
        if (all.some((u) => u.id !== user.id && String(u.email).toLowerCase() === mailEl.value.trim().toLowerCase())) {
          FORM.setFieldError(mailEl, "Email này đã được tài khoản khác sử dụng.");
          FORM.setLoading(btn, false);
          return;
        }
        const name = nameEl.value.trim();
        const email = mailEl.value.trim();
        const saved = await API.update("users", user.id, { name, email });
        UI.setSessionUser({ ...UI.getSessionUser(), name, email });
        const avatar = document.querySelector(".header-user .avatar");
        if (avatar) avatar.textContent = initials(name);
        UI.showToast("Đã lưu hồ sơ.");
        render({ ...user, ...(saved || {}), name, email });
      } catch (_) {
        UI.showToast("Không lưu được hồ sơ. Hãy thử lại.");
        FORM.setLoading(btn, false);
      }
    });
  }

  T.load(card, async () => {
    const session = UI.getSessionUser();
    const user = await API.getById("users", session.id);
    if (!user) throw new Error("not found");
    render(user);
  });
})();

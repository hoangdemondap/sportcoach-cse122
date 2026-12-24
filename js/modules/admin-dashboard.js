/**
 * SportCoach — Tổng quan Quản trị viên (pages/admin-dashboard.html · SV3 · CRUD: R, duyệt nhanh = U)
 *
 * 1. 5 ô số liệu: người dùng, chờ duyệt, giáo án, video động tác, góp ý.
 * 2. Biểu đồ đường: tổng quãng đường tập mỗi tuần (dùng SportCoachStudent.drawLineChart của SV1).
 * 3. Biểu đồ vòng (SVG): học liệu (giáo án + video) theo từng môn.
 * 4. Việc cần xử lý: tài khoản chờ duyệt (Duyệt / Từ chối ngay tại đây), môn đang tắt, góp ý của khách.
 */
(function () {
  const A = window.SportCoachAdmin;
  const S = window.SportCoachStudent;
  const { escapeHtml } = A;
  const DONUT_COLORS = ["#c2410c", "#16a34a", "#0ea5e9", "#7c3aed", "#be123c", "#0f766e"];

  const statsEl = document.getElementById("admin-stats");
  let data = null;

  // ---------- 1. Ô số liệu ----------
  function statCard(label, value, sub, extraClass) {
    return `
      <article class="card stat ${extraClass || ""}">
        <span class="stat-label">${label}</span>
        <span class="stat-value">${value}</span>
        <span class="admin-stat-sub">${sub}</span>
      </article>`;
  }

  function renderStats() {
    const { users, plans, moves, feedbacks } = data;
    const active = users.filter((u) => u.status === "active").length;
    const pending = users.filter((u) => u.status === "pending").length;
    const count = (role) => users.filter((u) => u.role === role && u.status === "active").length;
    statsEl.innerHTML = [
      statCard("Tổng người dùng", users.length, `${active} đang hoạt động · ${count("student")} HS, ${count("teacher")} GV`),
      statCard("Chờ duyệt", pending, pending ? '<a href="./admin-user-management.html?status=pending">Duyệt ngay →</a>' : "Không có tài khoản chờ", pending ? "stat-warn" : ""),
      statCard("Giáo án", plans.length, `${plans.filter((p) => p.status === "active").length} đang dùng · ${plans.filter((p) => p.status === "archived").length} lưu trữ`),
      statCard("Video động tác", moves.length, `${moves.filter((m) => m.isPublic).length} công khai cho khách`),
      statCard("Góp ý của khách", feedbacks.length, feedbacks.length ? `Mới nhất ${A.timeAgo(feedbacks[feedbacks.length - 1].createdAt)}` : "Chưa có góp ý"),
    ].join("");
  }

  // ---------- 2. Biểu đồ quãng đường theo tuần ----------
  function renderActivity() {
    const area = document.getElementById("activity-area");
    const weeks = S.weeklyStats(data.logs).slice(-8);
    if (!weeks.length) {
      SportCoachUI.renderState(area, "empty", "Chưa có nhật ký luyện tập nào.");
      return;
    }
    const canvas = document.getElementById("activity-chart");
    S.drawLineChart(canvas, {
      labels: weeks.map((w) => `T${w.week}`),
      values: weeks.map((w) => w.distance),
      height: 250,
      labelLast: true,
      format: (v) => `${S.formatNumber(v, 0)} m`,
    });
    canvas.setAttribute("aria-label", `Quãng đường tập theo tuần: ${weeks.map((w) => `tuần ${w.week} ${S.formatNumber(w.distance)} mét, ${w.sessions} buổi`).join(", ")}`);
  }

  // ---------- 3. Biểu đồ vòng học liệu theo môn ----------
  function renderDonut() {
    const box = document.getElementById("donut-box");
    const rows = data.sports
      .map((s) => ({
        name: s.name,
        disabled: s.status !== "active",
        value: data.plans.filter((p) => p.sportId === s.id).length + data.moves.filter((m) => m.sportId === s.id).length,
      }))
      .filter((r) => r.value > 0);
    const total = rows.reduce((a, r) => a + r.value, 0);
    if (!total) {
      SportCoachUI.renderState(box, "empty", "Chưa có giáo án hay video nào.");
      return;
    }

    // Mỗi lát là 1 vòng tròn có stroke-dasharray = độ dài lát (chu vi r=15.9155 ≈ 100)
    let offset = 0;
    const slices = rows
      .map((r, i) => {
        const pct = (r.value / total) * 100;
        const slice = `<circle r="15.9155" cx="21" cy="21" fill="none" stroke="${DONUT_COLORS[i % DONUT_COLORS.length]}" stroke-width="6"
          stroke-dasharray="${pct} ${100 - pct}" stroke-dashoffset="${25 - offset}"></circle>`;
        offset += pct;
        return slice;
      })
      .join("");

    box.innerHTML = `
      <svg class="donut" viewBox="0 0 42 42" role="img" aria-label="${rows.map((r) => `${r.name} ${Math.round((r.value / total) * 100)}%`).join(", ")}">
        ${slices}
        <text x="21" y="20" text-anchor="middle" class="donut-total">${total}</text>
        <text x="21" y="25.5" text-anchor="middle" class="donut-label">học liệu</text>
      </svg>
      <ul class="donut-legend">
        ${rows
          .map(
            (r, i) => `
          <li><i style="background:${DONUT_COLORS[i % DONUT_COLORS.length]}"></i>${escapeHtml(r.name)}
            <b>${Math.round((r.value / total) * 100)}%</b>${r.disabled ? ' <span class="badge badge-neutral">Đang tắt</span>' : ""}</li>`
          )
          .join("")}
      </ul>`;
  }

  // ---------- 4. Việc cần xử lý ----------
  function renderTodo() {
    const list = document.getElementById("todo-list");
    const pending = data.users.filter((u) => u.status === "pending");
    const disabled = data.sports.filter((s) => s.status !== "active");
    const items = [];

    pending.forEach((u) =>
      items.push(`
        <li class="todo-item" data-user="${u.id}">
          ${A.avatar(u.name)}
          <div class="todo-text">
            <p><b>${escapeHtml(u.name)}</b> đăng ký tài khoản ${escapeHtml(A.ROLE_NAMES[u.role] || u.role)}</p>
            <span class="text-muted">${u.role === "student" ? `Lớp ${escapeHtml(u.grade)} · ` : ""}${escapeHtml(u.email)} · ${A.timeAgo(u.createdAt)}</span>
          </div>
          <span class="badge badge-warning">Chờ duyệt</span>
          <div class="todo-actions">
            <button class="btn btn-sm" type="button" data-reject="${u.id}" aria-label="Từ chối ${escapeHtml(u.name)}">Từ chối</button>
            <button class="btn btn-primary btn-sm" type="button" data-approve="${u.id}" aria-label="Duyệt ${escapeHtml(u.name)}">Duyệt</button>
          </div>
        </li>`)
    );
    disabled.forEach((s) =>
      items.push(`
        <li class="todo-item">
          <span class="avatar todo-icon" aria-hidden="true">!</span>
          <div class="todo-text">
            <p><b>Môn ${escapeHtml(s.name)}</b> đang bị vô hiệu hoá</p>
            <span class="text-muted">Học sinh và giáo viên không chọn được môn này.</span>
          </div>
          <span class="badge badge-neutral">Cấu hình</span>
          <div class="todo-actions"><a class="btn btn-sm" href="./admin-sport-config.html?sport=${s.id}">Xem</a></div>
        </li>`)
    );
    data.feedbacks
      .slice()
      .reverse()
      .slice(0, 3)
      .forEach((f) =>
        items.push(`
        <li class="todo-item">
          <span class="avatar todo-icon todo-feedback" aria-hidden="true">GY</span>
          <div class="todo-text">
            <p><b>Góp ý từ ${escapeHtml(f.senderName || "khách")}:</b> ${escapeHtml(f.suggestion)}</p>
            <span class="text-muted">Môn ${escapeHtml(f.sportName || "—")} · ${A.timeAgo(f.createdAt)}</span>
          </div>
          <span class="badge badge-info">Góp ý</span>
        </li>`)
      );

    document.getElementById("todo-count").textContent = `${pending.length + disabled.length} việc cần xử lý`;
    if (!items.length) {
      SportCoachUI.renderState(list, "empty", "Tuyệt vời! Không còn việc nào cần xử lý.");
      return;
    }
    list.innerHTML = items.join("");
    list.querySelectorAll("[data-approve]").forEach((b) => b.addEventListener("click", () => decide(Number(b.dataset.approve), "active", b)));
    list.querySelectorAll("[data-reject]").forEach((b) => b.addEventListener("click", () => decide(Number(b.dataset.reject), "rejected", b)));
  }

  /** Duyệt (active) hoặc từ chối (rejected) một tài khoản đang chờ */
  async function decide(id, status, button) {
    const user = data.users.find((u) => u.id === id);
    if (status === "rejected") {
      const ok = await A.confirmDialog({
        title: "Từ chối tài khoản này?",
        html: `<b>${escapeHtml(user.name)}</b> sẽ không đăng nhập được. Bạn vẫn có thể mở lại trong trang Quản lý người dùng.`,
        confirmText: "Từ chối",
        tone: "danger",
      });
      if (!ok) return;
    }
    button.disabled = true;
    try {
      await SportCoachAPI.update("users", id, { status });
      user.status = status;
      SportCoachUI.showToast(status === "active" ? `Đã duyệt tài khoản ${user.name}` : `Đã từ chối tài khoản ${user.name}`);
      renderStats();
      renderTodo();
    } catch (err) {
      button.disabled = false;
      SportCoachUI.showToast("Không cập nhật được. Vui lòng thử lại.");
    }
  }

  async function load() {
    try {
      const [users, sports, plans, moves, logs, feedbacks] = await Promise.all(
        ["users", "sports", "lessonPlans", "moves", "trainingLogs", "feedbacks"].map((r) => SportCoachAPI.list(r))
      );
      data = { users, sports, plans, moves, logs, feedbacks };
      renderStats();
      renderActivity();
      renderDonut();
      renderTodo();
      S.onResize(renderActivity);
    } catch (err) {
      statsEl.classList.remove("grid", "grid-5");
      SportCoachUI.renderState(statsEl, "error", 'Không thể tải số liệu quản trị. <button class="btn btn-sm" type="button" id="retry">Thử lại</button>');
      document.getElementById("retry").addEventListener("click", () => window.location.reload());
    }
  }

  load();
})();

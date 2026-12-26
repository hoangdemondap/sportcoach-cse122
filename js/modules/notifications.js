/** SV2 — notifications (R/U, dùng chung): đọc bảng notifications theo userId, đánh dấu đã đọc. */
(function () {
  const T = SportCoachTeacher;
  const API = SportCoachAPI;
  const UI = SportCoachUI;
  const esc = T.esc;
  const list = document.getElementById("nt-list");
  const markAll = document.getElementById("nt-all");
  const TYPES = { grading: "Chấm điểm", schedule: "Lịch học", tournament: "Thi đấu", system: "Hệ thống" };
  let items = [];
  let filter = "all";

  function timeText(iso) {
    return `${T.formatDate(iso)} ${new Date(iso).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`;
  }

  function load() {
    return T.load(list, async () => {
      const uid = Number(UI.getSessionUser().id);
      items = (await API.list("notifications")).filter((n) => Number(n.userId) === uid).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      render();
    });
  }

  function render() {
    const unread = items.filter((n) => !n.read).length;
    document.querySelectorAll("[data-filter]").forEach((b) => {
      const on = b.dataset.filter === filter;
      b.setAttribute("aria-selected", on);
      b.tabIndex = on ? 0 : -1;
      b.textContent = b.dataset.filter === "all" ? `Tất cả (${items.length})` : `Chưa đọc (${unread})`;
    });
    markAll.disabled = unread === 0;
    const rows = filter === "unread" ? items.filter((n) => !n.read) : items;
    if (!rows.length) {
      UI.renderState(list, "empty", filter === "unread" ? "Bạn đã đọc hết thông báo." : "Chưa có thông báo nào. Tin về lịch học, điểm và giải đấu sẽ hiện ở đây.");
      return;
    }
    list.innerHTML = rows.map((n) => `<div class="notif-item ${n.read ? "is-read" : ""}"><span class="notif-dot" aria-hidden="true"></span><div>
      <strong>${esc(n.title)}</strong> ${n.read ? "" : '<span class="badge badge-info">Mới</span>'}
      <p class="text-muted" style="margin:0.2rem 0">${esc(n.message)}</p>
      <small class="text-muted">${esc(TYPES[n.type] || n.type)} · <time datetime="${esc(n.createdAt)}">${timeText(n.createdAt)}</time></small>
      <div style="margin-top:0.4rem">${n.link ? `<a class="btn btn-sm" href="${esc(n.link)}" data-open="${n.id}">Xem chi tiết</a> ` : ""}${n.read ? "" : `<button class="btn btn-sm" type="button" data-read="${n.id}">Đánh dấu đã đọc</button>`}</div></div></div>`).join("");
  }

  async function markRead(ids) {
    try {
      await Promise.all(ids.map((id) => API.update("notifications", id, { read: true })));
      items.forEach((n) => { if (ids.includes(n.id)) n.read = true; });
      render();
    } catch (_) {
      UI.showToast("Không cập nhật được. Hãy thử lại.");
    }
  }

  list.addEventListener("click", (e) => {
    const r = e.target.closest("[data-read]");
    const o = e.target.closest("[data-open]");
    if (r) markRead([Number(r.dataset.read)]);
    if (o) API.update("notifications", Number(o.dataset.open), { read: true });
  });
  document.querySelector(".tabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-filter]");
    if (b) { filter = b.dataset.filter; render(); }
  });
  markAll.addEventListener("click", () => markRead(items.filter((n) => !n.read).map((n) => n.id)));
  load();
})();

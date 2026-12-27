/**
 * SportCoach — Hàm dùng chung cho 5 màn Giáo viên + Hồ sơ + Thông báo (SV2)
 * Gắn vào window.SportCoachTeacher. Chỉ dùng API có sẵn: SportCoachAPI, SportCoachUI, SportCoachForm.
 */
(function (global) {
  const UI = global.SportCoachUI;
  const FORM = global.SportCoachForm;

  function esc(text) {
    const div = document.createElement("div");
    div.textContent = text == null ? "" : String(text);
    return div.innerHTML.replace(/"/g, "&quot;");
  }

  /** Giáo viên đang đăng nhập (main.js đã chặn sai vai trò). */
  function me() {
    const user = UI.getSessionUser();
    return { ...user, id: Number(user.id) || 4 };
  }

  /** "Khối 10-12" → [10, 11, 12]; "Khối 10" → [10] */
  function levels(user) {
    const m = String(user.grade || "").match(/(\d+)(?:\D+(\d+))?/);
    const from = m ? Number(m[1]) : 10;
    const to = m && m[2] ? Number(m[2]) : from;
    const out = [];
    for (let i = from; i <= to; i += 1) out.push(i);
    return out;
  }

  /** "10A1" / "Khối 10" / "10" → 10 */
  function level(text) {
    const m = String(text || "").match(/\d+/);
    return m ? Number(m[0]) : 0;
  }

  function formatDate(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const p = (n) => String(n).padStart(2, "0");
    return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
  }

  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  const STATUS = {
    active: ["success", "Đang hoạt động"],
    disabled: ["neutral", "Vô hiệu hóa"],
    archived: ["neutral", "Lưu trữ"],
    draft: ["info", "Bản nháp"],
    pending: ["warning", "Đang chờ"],
    completed: ["success", "Hoàn thành"],
    upcoming: ["info", "Sắp diễn ra"],
  };

  function badge(status) {
    const [tone, label] = STATUS[status] || ["neutral", status];
    return `<span class="badge badge-${tone}">${esc(label)}</span>`;
  }

  /** Ô nhập chuẩn (kèm span lỗi). o: { id, label, type, value, options, rows, hint, attrs, cls } */
  function field(o) {
    const v = o.value == null ? "" : o.value;
    const attrs = o.attrs || "";
    let control;
    if (o.type === "select") {
      control = `<select class="form-control" id="${o.id}" ${attrs}>${o.options
        .map(([val, txt]) => `<option value="${esc(val)}"${String(val) === String(v) ? " selected" : ""}>${esc(txt)}</option>`)
        .join("")}</select>`;
    } else if (o.type === "textarea") {
      control = `<textarea class="form-control" id="${o.id}" rows="${o.rows || 3}" ${attrs}>${esc(v)}</textarea>`;
    } else {
      control = `<input class="form-control" id="${o.id}" type="${o.type || "text"}" value="${esc(v)}" ${attrs} />`;
    }
    return `<div class="form-group ${o.cls || ""}"><label class="form-label" for="${o.id}">${esc(o.label)}</label>${control}${
      o.hint ? `<span class="form-hint">${o.hint}</span>` : ""
    }<span class="form-error" id="${o.id}-error" hidden></span></div>`;
  }

  /** Môn mặc định cho bản ghi mới: môn đầu tiên đang hoạt động ("" nếu Quản trị đã tắt hết). */
  function firstSportId(sports) {
    const s = sports.find((x) => x.status === "active");
    return s ? s.id : "";
  }

  /**
   * Lựa chọn cho ô "Môn thể thao": chỉ môn đang hoạt động.
   * Bản ghi cũ thuộc môn đã tắt vẫn giữ môn đó để khi sửa không bị đổi nhầm sang môn khác.
   */
  function sportOptions(sports, currentId) {
    return sports
      .filter((s) => s.status === "active" || s.id === currentId)
      .map((s) => [s.id, s.status === "active" ? s.name : `${s.name} (tạm ngưng)`]);
  }

  /** Luật kiểm tra ô "Môn thể thao" (trống khi Quản trị đã tắt hết các môn). */
  function checkSport(value) {
    return value ? "" : "Chưa có môn nào đang hoạt động.";
  }

  /**
   * Tải dữ liệu + vẽ: hiện "đang tải", chạy fn() (tự vẽ vào el), lỗi thì hiện thông báo + nút Thử lại.
   */
  async function load(el, fn) {
    UI.renderState(el, "loading", "Đang tải dữ liệu…");
    try {
      await fn();
    } catch (_) {
      UI.renderState(el, "error", 'Không tải được dữ liệu. Kiểm tra kết nối rồi thử lại. <button class="btn btn-sm" type="button" data-retry>Thử lại</button>');
      const btn = el.querySelector("[data-retry]");
      if (btn) btn.addEventListener("click", () => load(el, fn));
    }
  }

  /**
   * Hộp thoại (dùng .modal-backdrop/.modal). onSubmit(form) trả false để giữ hộp thoại mở (khi form sai).
   * Trả về Promise<boolean>: true nếu đã lưu/xác nhận, false nếu hủy.
   */
  function openModal({ title, body, submitLabel = "Lưu", cancelLabel = "Hủy", wide = false, danger = false, onSubmit }) {
    return new Promise((resolve) => {
      const opener = document.activeElement;
      const uid = `m${Date.now()}`;
      const back = document.createElement("div");
      back.className = "modal-backdrop";
      back.innerHTML = `<div class="modal${wide ? " modal-wide" : ""}" role="dialog" aria-modal="true" aria-labelledby="${uid}-t">
        <form novalidate><h2 class="card-title" id="${uid}-t">${esc(title)}</h2><div>${body}</div>
        <div class="modal-actions"><button class="btn" type="button" data-cancel>${esc(cancelLabel)}</button>
        <button class="btn ${danger ? "btn-danger" : "btn-primary"}" type="submit">${esc(submitLabel)}</button></div></form></div>`;
      document.body.appendChild(back);
      const form = back.querySelector("form");
      const submit = form.querySelector("[type=submit]");
      const close = (result) => {
        back.remove();
        if (opener && opener.focus) opener.focus();
        resolve(result);
      };
      form.querySelector("[data-cancel]").addEventListener("click", () => close(false));
      back.addEventListener("mousedown", (e) => { if (e.target === back) close(false); });
      back.addEventListener("keydown", (e) => { if (e.key === "Escape") close(false); });
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        FORM.setLoading(submit, true);
        let ok = true;
        try {
          ok = onSubmit ? await onSubmit(form) : true;
        } catch (_) {
          ok = false;
          UI.showToast("Không lưu được. Hãy thử lại.");
        }
        if (back.isConnected) FORM.setLoading(submit, false);
        if (ok !== false) close(true);
      });
      (form.querySelector("input, select, textarea") || form.querySelector("[data-cancel]")).focus();
    });
  }

  function confirmBox(message, confirmLabel = "Xác nhận") {
    return openModal({ title: "Xác nhận", body: `<p class="text-muted">${esc(message)}</p>`, submitLabel: confirmLabel, danger: true });
  }

  global.SportCoachTeacher = { esc, me, levels, level, formatDate, round1, badge, field, firstSportId, sportOptions, checkSport, load, openModal, confirmBox };
})(window);

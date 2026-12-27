/** SV2 — teacher-lesson-plan (C/R/U/D): soạn giáo án + sơ đồ sân SVG tương tác (Mục 11 – Cách 2). */
(function () {
  const T = SportCoachTeacher;
  const API = SportCoachAPI;
  const UI = SportCoachUI;
  const FORM = SportCoachForm;
  const esc = T.esc;
  const side = document.getElementById("lp-side");
  const detail = document.getElementById("lp-detail");
  const me = T.me();
  const lv = T.levels(me);
  const STATUS = [["active", "Đang dùng"], ["draft", "Bản nháp"], ["archived", "Lưu trữ"]];
  let plans = [];
  let sports = [];
  let moves = [];
  let scores = [];
  let cur = null;

  const blank = () => ({
    id: null, title: "", grade: String(lv[0]), week: 1, sportId: T.firstSportId(sports), teacherId: me.id, moveIds: [], durationMinutes: 45,
    phases: { warmup: "10 phút: ", main: "28 phút: ", cooldown: "7 phút: " }, fieldZones: [], status: "draft",
  });

  function load() {
    return T.load(side, async () => {
      [plans, sports, moves, scores] = await Promise.all(["lessonPlans", "sports", "moves", "skillScores"].map((r) => API.list(r)));
      plans = plans.filter((p) => p.teacherId === me.id).sort((a, b) => b.week - a.week);
      renderList();
    });
  }

  function renderList() {
    side.innerHTML = `<div class="row-between"><h2 class="card-title">Giáo án của tôi</h2><button class="btn btn-primary btn-sm" type="button" data-new>+ Giáo án mới</button></div>` +
      (plans.length ? `<ul class="sv2-list">${plans.map((p) => `<li><button class="sv2-item" type="button" data-id="${p.id}"${cur && cur.id === p.id ? ' aria-current="true"' : ""}>${esc(p.title)}<small>Tuần ${p.week} · Khối ${esc(p.grade)}</small>${T.badge(p.status)}</button></li>`).join("")}</ul>`
        : '<div class="state-box empty">Chưa có giáo án nào. Nhấn "+ Giáo án mới" để bắt đầu.</div>');
  }

  function pick(id) {
    cur = id === "new" ? blank() : JSON.parse(JSON.stringify(plans.find((p) => p.id === id) || blank()));
    renderList();
    const ph = cur.phases || {};
    detail.innerHTML = `
      <form class="card" id="lp-form" novalidate>
        <h2 class="card-title">${cur.id ? "Sửa giáo án" : "Giáo án mới"}</h2>
        ${T.field({ id: "lp-title", label: "Tiêu đề giáo án", value: cur.title })}
        <div class="form-row">${T.field({ id: "lp-week", label: "Tuần", type: "number", value: cur.week, attrs: 'min="1" max="40" step="1"' })}${T.field({ id: "lp-grade", label: "Khối lớp", type: "select", options: lv.map((n) => [String(n), `Khối ${n}`]), value: String(cur.grade) })}</div>
        <div class="form-row">${T.field({ id: "lp-sport", label: "Môn thể thao", type: "select", options: T.sportOptions(sports, cur.sportId), value: cur.sportId })}${T.field({ id: "lp-status", label: "Trạng thái", type: "select", options: STATUS, value: cur.status })}</div>
        ${T.field({ id: "lp-dur", label: "Tổng thời lượng (phút)", type: "number", value: cur.durationMinutes, attrs: 'min="10" max="180" step="1"' })}
        <div class="form-group"><span class="form-label" id="lp-moves-label">Video động tác gắn vào giáo án</span>
          <div id="lp-moves" tabindex="-1" role="group" aria-labelledby="lp-moves-label">${moves.filter((m) => m.status === "active" || (cur.moveIds || []).includes(m.id)).map((m) =>
            `<label class="sv2-check"><input type="checkbox" name="moveIds" value="${m.id}"${(cur.moveIds || []).includes(m.id) ? " checked" : ""} /> ${esc(m.title)}</label>`).join("")}</div>
          <span class="form-error" id="lp-moves-error" hidden></span></div>
        ${T.field({ id: "lp-warm", label: "Khởi động", type: "textarea", rows: 2, value: ph.warmup, hint: 'Ví dụ: "10 phút: Chạy nhẹ 2 vòng sân"' })}
        ${T.field({ id: "lp-main", label: "Luyện tập", type: "textarea", rows: 2, value: ph.main })}
        ${T.field({ id: "lp-cool", label: "Thả lỏng", type: "textarea", rows: 2, value: ph.cooldown })}
        <div class="modal-actions" style="justify-content:flex-start"><button class="btn btn-primary" type="submit">Lưu giáo án</button>${cur.id ? '<button class="btn btn-danger" type="button" id="lp-del">Xóa giáo án</button>' : ""}</div>
      </form>
      <article class="card" style="margin-top:1rem"><div class="row-between"><h2 class="card-title">Sơ đồ sân tập</h2><button class="btn btn-sm" type="button" id="lp-addzone">+ Thêm điểm</button></div>
        <div id="lp-svg"></div><p class="form-hint">Nhấn vào sân để thêm điểm, nhấn vào chấm để sửa hoặc xóa (Tab + Enter nếu dùng bàn phím). Nhớ bấm "Lưu giáo án" để lưu các thay đổi.</p></article>`;
    drawField();
    document.getElementById("lp-form").addEventListener("submit", save);
    document.getElementById("lp-addzone").addEventListener("click", () => editZone(null, 50, 50));
    const del = document.getElementById("lp-del");
    if (del) del.addEventListener("click", remove);
  }

  function drawField() {
    document.getElementById("lp-svg").innerHTML = `<svg class="field-svg sv2-field" viewBox="0 0 640 240" role="img" aria-label="Sơ đồ sân tập, ${cur.fieldZones.length} điểm"><rect x="40" y="110" width="560" height="2" fill="#fff"/><rect x="40" y="150" width="560" height="2" fill="#fff"/>${cur.fieldZones.map((z, i) =>
      `<g class="sv2-zone" data-i="${i}" tabindex="0" role="button" aria-label="Sửa điểm: ${esc(z.label)}"><circle cx="${z.x * 6.4}" cy="${z.y * 2.4}" r="10" fill="#16a34a"><title>${esc(z.label)}</title></circle><text x="${Math.min(z.x * 6.4 + 15, 560)}" y="${z.y * 2.4 + 4}" font-size="13" font-weight="600" fill="#0f172a">${esc(z.label)}</text></g>`).join("")}</svg>`;
  }

  async function editZone(i, x, y) {
    const z = i == null ? { label: "", x, y } : cur.fieldZones[i];
    const pr = T.openModal({
      title: i == null ? "Thêm điểm trên sân" : "Sửa điểm trên sân",
      body: T.field({ id: "z-label", label: "Tên điểm / chú thích", value: z.label }) +
        `<div class="form-row">${T.field({ id: "z-x", label: "Vị trí ngang X (0–100%)", type: "number", value: z.x, attrs: 'min="0" max="100" step="1"' })}${T.field({ id: "z-y", label: "Vị trí dọc Y (0–100%)", type: "number", value: z.y, attrs: 'min="0" max="100" step="1"' })}</div>` +
        (i == null ? "" : '<button class="btn btn-sm btn-danger" type="button" id="z-del">Xóa điểm này</button>'),
      onSubmit: (form) => {
        const g = (id) => form.querySelector(`#${id}`);
        const range = (x) => (Number.isFinite(Number(x)) && x !== "" && Number(x) >= 0 && Number(x) <= 100 ? "" : "Nhập số từ 0 đến 100.");
        if (!FORM.validate([{ input: g("z-label"), check: (v) => (v.length < 2 || v.length > 60 ? "Tên điểm từ 2 đến 60 ký tự." : "") }, { input: g("z-x"), check: range }, { input: g("z-y"), check: range }])) return false;
        const next = { x: Math.round(Number(g("z-x").value)), y: Math.round(Number(g("z-y").value)), label: g("z-label").value.trim() };
        if (i == null) cur.fieldZones.push(next); else cur.fieldZones[i] = next;
        drawField();
        return true;
      },
    });
    const zDel = document.getElementById("z-del");
    if (zDel) zDel.addEventListener("click", () => {
      cur.fieldZones.splice(i, 1);
      drawField();
      document.querySelector(".modal-backdrop [data-cancel]").click();
    });
    await pr;
  }

  async function save(e) {
    e.preventDefault();
    const form = e.target;
    const g = (id) => form.querySelector(`#${id}`);
    const ok = FORM.validate([
      { input: g("lp-title"), check: (x) => (x.length < 5 ? "Tiêu đề tối thiểu 5 ký tự." : "") },
      { input: g("lp-week"), check: (x) => (Number.isInteger(Number(x)) && Number(x) >= 1 && Number(x) <= 40 ? "" : "Tuần từ 1 đến 40.") },
      { input: g("lp-sport"), check: T.checkSport },
      { input: g("lp-dur"), check: (x) => (Number.isInteger(Number(x)) && Number(x) >= 10 && Number(x) <= 180 ? "" : "Nhập số phút từ 10 đến 180.") },
      { input: g("lp-warm"), check: (x) => (x.length < 5 ? "Mô tả giai đoạn khởi động (tối thiểu 5 ký tự)." : "") },
      { input: g("lp-main"), check: (x) => (x.length < 5 ? "Mô tả giai đoạn luyện tập (tối thiểu 5 ký tự)." : "") },
      { input: g("lp-cool"), check: (x) => (x.length < 5 ? "Mô tả giai đoạn thả lỏng (tối thiểu 5 ký tự)." : "") },
    ]);
    const moveIds = [...form.querySelectorAll('input[name="moveIds"]:checked')].map((c) => Number(c.value));
    const anchor = g("lp-moves");
    if (!moveIds.length) FORM.setFieldError(anchor, "Chọn ít nhất một video động tác."); else FORM.clearFieldError(anchor);
    if (!ok || !moveIds.length) return;
    const status = g("lp-status").value;
    if (status === "archived" && (!cur.id || cur.status !== "archived") && !(await T.confirmBox("Lưu trữ giáo án này? Học sinh sẽ không còn thấy giáo án.", "Lưu trữ"))) return;
    const body = {
      title: g("lp-title").value.trim(), grade: g("lp-grade").value, week: Number(g("lp-week").value), sportId: Number(g("lp-sport").value), teacherId: me.id,
      moveIds, durationMinutes: Number(g("lp-dur").value), phases: { warmup: g("lp-warm").value.trim(), main: g("lp-main").value.trim(), cooldown: g("lp-cool").value.trim() },
      fieldZones: cur.fieldZones, status, updatedAt: new Date().toISOString(),
    };
    const btn = form.querySelector("[type=submit]");
    FORM.setLoading(btn, true);
    try {
      const saved = cur.id ? await API.update("lessonPlans", cur.id, body) : await API.create("lessonPlans", body);
      UI.showToast("Đã lưu giáo án.");
      await load();
      pick(saved.id);
    } catch (_) {
      UI.showToast("Không lưu được giáo án. Hãy thử lại.");
      FORM.setLoading(btn, false);
    }
  }

  async function remove() {
    if (scores.some((s) => s.lessonPlanId === cur.id)) {
      UI.showToast("Giáo án đã có bài chấm điểm, hãy chuyển sang Lưu trữ thay vì xóa.");
      return;
    }
    if (!(await T.confirmBox(`Xóa giáo án "${cur.title}"? Thao tác này không thể hoàn tác.`, "Xóa"))) return;
    try {
      await API.remove("lessonPlans", cur.id);
      cur = null;
      detail.innerHTML = '<article class="card"><div class="state-box success">Đã xóa giáo án.</div></article>';
      await load();
    } catch (_) {
      UI.showToast("Không xóa được giáo án. Hãy thử lại.");
    }
  }

  side.addEventListener("click", (e) => {
    const b = e.target.closest("[data-id],[data-new]");
    if (b) pick(b.hasAttribute("data-new") ? "new" : Number(b.dataset.id));
  });
  detail.addEventListener("click", (e) => {
    const svg = e.target.closest("svg.sv2-field");
    if (!svg) return;
    const g = e.target.closest("[data-i]");
    if (g) return editZone(Number(g.dataset.i));
    const r = svg.getBoundingClientRect();
    return editZone(null, Math.round(((e.clientX - r.left) / r.width) * 100), Math.round(((e.clientY - r.top) / r.height) * 100));
  });
  detail.addEventListener("keydown", (e) => {
    const g = e.target.closest && e.target.closest("[data-i]");
    if (g && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      editZone(Number(g.dataset.i));
    }
  });
  load();
})();

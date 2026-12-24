/**
 * SportCoach — Cấu hình môn thể thao (pages/admin-sport-config.html · SV3 · CRUD: R/U)
 *
 * R: danh sách `sports` kèm số giáo án / video của từng môn; tab "Tiết học" và "Thiết bị sân bãi".
 * U: nút gạt bật/tắt (active ↔ disabled) và khung "Sửa" (số tiết/tuần, thiết bị, mô tả).
 * Mọi thay đổi được giữ tạm ("bản nháp") → thanh "Bạn có thay đổi chưa lưu" với Hoàn tác / Lưu thay đổi.
 * Tắt một môn đang có giáo án / video → hỏi xác nhận trước khi lưu. Rời trang khi chưa lưu → trình duyệt hỏi lại.
 * Mở với ?sport=<id> để chọn sẵn môn (link từ trang Tổng quan).
 */
(function () {
  const A = window.SportCoachAdmin;
  const F = window.SportCoachForm;
  const { escapeHtml } = A;
  const $ = (id) => document.getElementById(id);
  const COLORS = { ATH: "#c2410c", FTB: "#16a34a", SWM: "#0369a1", AER: "#7c3aed" };

  const root = $("config-root");
  let sports = [];
  let plans = [];
  let moves = [];
  const drafts = new Map(); // id → { periodsPerWeek?, equipment?, description?, status? }
  let selectedId = Number(new URLSearchParams(location.search).get("sport")) || null;
  let tab = "sports";

  /** Môn sau khi áp bản nháp (để hiển thị) */
  function view(sport) {
    return { ...sport, ...(drafts.get(sport.id) || {}) };
  }

  function usage(id) {
    return {
      plans: plans.filter((p) => p.sportId === id && p.status === "active").length,
      moves: moves.filter((m) => m.sportId === id && m.status === "active").length,
    };
  }

  function sportIcon(s) {
    const short = s.name
      .split(/\s+/)
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
    return `<span class="sport-icon" style="background:${s.status === "active" ? COLORS[s.code] || "#0f766e" : "#94a3b8"}" aria-hidden="true">${escapeHtml(short)}</span>`;
  }

  /** Ghi một thay đổi vào bản nháp; nếu giá trị trở về như cũ thì bỏ khỏi bản nháp */
  function stage(id, patch) {
    const original = sports.find((s) => s.id === id);
    const next = { ...(drafts.get(id) || {}), ...patch };
    Object.keys(next).forEach((key) => {
      if (String(next[key]) === String(original[key])) delete next[key];
    });
    if (Object.keys(next).length) drafts.set(id, next);
    else drafts.delete(id);
    render();
  }

  // ======================= Vẽ trang =======================
  function render() {
    if (tab === "sports") renderSports();
    else if (tab === "periods") renderPeriods();
    else renderEquipment();
    renderUnsaved();
  }

  function renderSports() {
    const items = sports.map(view);
    if (!items.length) {
      SportCoachUI.renderState(root, "empty", "Chưa có môn thể thao nào.");
      return;
    }
    if (!items.some((s) => s.id === selectedId)) selectedId = items[0].id;

    root.innerHTML = `
      <div class="config-layout">
        <ul class="card sport-list" aria-label="Danh sách môn">
          ${items
            .map((s) => {
              const u = usage(s.id);
              const on = s.status === "active";
              return `
              <li class="sport-row ${s.id === selectedId ? "is-selected" : ""} ${on ? "" : "is-off"} ${drafts.has(s.id) ? "is-changed" : ""}">
                ${sportIcon(s)}
                <div class="sport-info">
                  <span class="sport-name"><b>${escapeHtml(s.name)}</b>${on ? "" : '<span class="badge badge-neutral">Vô hiệu hoá</span>'}${drafts.has(s.id) ? '<span class="badge badge-warning">Chưa lưu</span>' : ""}</span>
                  <span class="text-muted">${escapeHtml(s.description || "")}</span>
                  <span class="sport-usage">${u.plans} giáo án · ${u.moves} video đang dùng</span>
                </div>
                <span class="sport-periods">${s.periodsPerWeek} tiết/tuần</span>
                <button class="toggle" type="button" role="switch" data-toggle="${s.id}" aria-checked="${on}" aria-label="${on ? "Tắt" : "Bật"} môn ${escapeHtml(s.name)}"></button>
                <button class="btn btn-sm" type="button" data-select="${s.id}" aria-label="Sửa môn ${escapeHtml(s.name)}">Sửa</button>
              </li>`;
            })
            .join("")}
        </ul>
        <aside class="card sport-editor" id="sport-editor" aria-labelledby="editor-title"></aside>
      </div>`;

    root.querySelectorAll("[data-toggle]").forEach((b) =>
      b.addEventListener("click", () => {
        const id = Number(b.dataset.toggle);
        stage(id, { status: view(sports.find((s) => s.id === id)).status === "active" ? "disabled" : "active" });
        root.querySelector(`[data-toggle="${id}"]`).focus();
      })
    );
    root.querySelectorAll("[data-select]").forEach((b) =>
      b.addEventListener("click", () => {
        selectedId = Number(b.dataset.select);
        render();
        $("e-periods").focus();
      })
    );
    renderEditor();
  }

  function renderEditor() {
    const editor = $("sport-editor");
    const s = view(sports.find((x) => x.id === selectedId));
    const u = usage(s.id);
    editor.innerHTML = `
      <span class="badge badge-accent">${escapeHtml(s.code || "")} · ${escapeHtml(s.name)}</span>
      <h2 class="card-title" id="editor-title">Sửa cấu hình môn</h2>
      <p class="text-muted editor-note">Thay đổi sẽ nằm ở thanh "chưa lưu" bên dưới cho tới khi bạn bấm Lưu.</p>
      <form id="editor-form" novalidate>
        <div class="form-group">
          <label class="form-label" for="e-periods">Số tiết / tuần</label>
          <input class="form-control" type="number" id="e-periods" min="0" max="10" step="1" value="${Number(s.periodsPerWeek) || 0}" />
          <span class="form-error" id="e-periods-error" hidden></span>
        </div>
        <div class="form-group">
          <label class="form-label" for="e-equipment">Thiết bị sân bãi</label>
          <textarea class="form-control" id="e-equipment" rows="3" maxlength="200">${escapeHtml(s.equipment || "")}</textarea>
          <span class="form-hint">Ngăn cách bằng dấu phẩy. Tối đa 200 ký tự.</span>
          <span class="form-error" id="e-equipment-error" hidden></span>
        </div>
        <div class="form-group">
          <label class="form-label" for="e-description">Mô tả ngắn</label>
          <textarea class="form-control" id="e-description" rows="2" maxlength="200">${escapeHtml(s.description || "")}</textarea>
          <span class="form-error" id="e-description-error" hidden></span>
        </div>
        <div class="editor-status">
          <span>Trạng thái: <b>${s.status === "active" ? "Đang hoạt động" : "Vô hiệu hoá"}</b></span>
          <span class="text-muted">${u.plans} giáo án, ${u.moves} video đang dùng môn này</span>
        </div>
        <div class="form-actions">
          <button class="btn btn-primary" type="submit">Áp dụng vào bản nháp</button>
          ${drafts.has(s.id) ? '<button class="btn" type="button" id="e-reset">Bỏ thay đổi môn này</button>' : ""}
        </div>
      </form>`;

    $("editor-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const periods = $("e-periods");
      const equipment = $("e-equipment");
      const description = $("e-description");
      const ok = F.validate([
        {
          input: periods,
          check: (v) => (v === "" ? "Vui lòng nhập số tiết." : !/^\d+$/.test(v) || Number(v) > 10 ? "Số tiết là số nguyên từ 0 đến 10." : ""),
        },
        { input: equipment, check: (v) => (!v ? "Vui lòng nhập thiết bị sân bãi." : v.length > 200 ? "Tối đa 200 ký tự." : "") },
        { input: description, check: (v) => (!v ? "Vui lòng nhập mô tả." : "") },
      ]);
      if (!ok) return;
      stage(s.id, { periodsPerWeek: Number(periods.value), equipment: equipment.value.trim(), description: description.value.trim() });
      SportCoachUI.showToast(drafts.has(s.id) ? `Đã ghi thay đổi môn ${s.name} vào bản nháp` : "Không có gì thay đổi");
    });
    const reset = $("e-reset");
    if (reset)
      reset.addEventListener("click", () => {
        drafts.delete(s.id);
        render();
      });
  }

  function renderPeriods() {
    const items = sports.map(view);
    const active = items.filter((s) => s.status === "active");
    const total = active.reduce((a, s) => a + (Number(s.periodsPerWeek) || 0), 0);
    root.innerHTML = `
      <article class="card">
        <div class="row-between">
          <h2 class="card-title">Phân bổ tiết học mỗi tuần</h2>
          <span class="badge badge-success">Tổng ${total} tiết/tuần (môn đang hoạt động)</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th scope="col">Môn</th><th scope="col" class="text-right">Số tiết/tuần</th><th scope="col">Tỉ lệ</th><th scope="col">Trạng thái</th></tr></thead>
            <tbody>
              ${items
                .map((s) => {
                  const pct = total && s.status === "active" ? Math.round((s.periodsPerWeek / total) * 100) : 0;
                  return `<tr>
                    <th scope="row">${escapeHtml(s.name)} ${drafts.has(s.id) ? '<span class="badge badge-warning">Chưa lưu</span>' : ""}</th>
                    <td class="text-right">${s.periodsPerWeek}</td>
                    <td><span class="progress period-bar" aria-hidden="true"><span style="width:${pct}%"></span></span> ${pct}%</td>
                    <td>${s.status === "active" ? '<span class="badge badge-success">Hoạt động</span>' : '<span class="badge badge-neutral">Vô hiệu hoá</span>'}</td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>
        <p class="text-muted">Muốn đổi số tiết: chuyển sang tab "Môn thể thao" và bấm "Sửa".</p>
      </article>`;
  }

  function renderEquipment() {
    const items = sports.map(view);
    root.innerHTML = `
      <div class="grid grid-2">
        ${items
          .map(
            (s) => `
          <article class="card equipment-card ${s.status === "active" ? "" : "is-off"}">
            <div class="row-between">
              <h2 class="card-title">${sportIcon(s)} ${escapeHtml(s.name)}</h2>
              <button class="btn btn-sm" type="button" data-edit-eq="${s.id}">Sửa</button>
            </div>
            <ul class="equipment-list">
              ${String(s.equipment || "")
                .split(",")
                .map((x) => x.trim())
                .filter(Boolean)
                .map((x) => `<li>${escapeHtml(x)}</li>`)
                .join("") || "<li>Chưa khai báo thiết bị.</li>"}
            </ul>
          </article>`
          )
          .join("")}
      </div>`;
    root.querySelectorAll("[data-edit-eq]").forEach((b) =>
      b.addEventListener("click", () => {
        selectedId = Number(b.dataset.editEq);
        showTab("sports");
        $("e-equipment").focus();
      })
    );
  }

  // ======================= Thanh "chưa lưu" =======================
  function describe(id, patch) {
    const name = sports.find((s) => s.id === id).name;
    const parts = [];
    if ("status" in patch) parts.push(`${patch.status === "active" ? "bật" : "tắt"} môn ${name}`);
    if ("periodsPerWeek" in patch) parts.push(`${name}: ${patch.periodsPerWeek} tiết/tuần`);
    if ("equipment" in patch) parts.push(`sửa thiết bị ${name}`);
    if ("description" in patch) parts.push(`sửa mô tả ${name}`);
    return parts;
  }

  function renderUnsaved() {
    const bar = $("unsaved-bar");
    bar.hidden = drafts.size === 0;
    $("unsaved-summary").textContent = [...drafts].flatMap(([id, patch]) => describe(id, patch)).join(" · ");
    document.body.classList.toggle("has-unsaved", drafts.size > 0);
  }

  async function saveAll() {
    const turningOff = [...drafts]
      .filter(([, p]) => p.status === "disabled")
      .map(([id]) => ({ sport: sports.find((s) => s.id === id), use: usage(id) }))
      .filter((x) => x.use.plans || x.use.moves);
    if (turningOff.length) {
      const ok = await A.confirmDialog({
        title: "Tắt môn đang được dùng?",
        html: turningOff
          .map((x) => `<b>${escapeHtml(x.sport.name)}</b> đang có ${x.use.plans} giáo án và ${x.use.moves} video. Học sinh sẽ không thấy môn này nữa.`)
          .join("<br>"),
        confirmText: "Vẫn tắt",
        tone: "danger",
      });
      if (!ok) return;
    }
    const button = $("save-all");
    F.setLoading(button, true);
    let saved = 0;
    try {
      for (const [id, patch] of [...drafts]) {
        const updated = await SportCoachAPI.update("sports", id, patch);
        const sport = sports.find((s) => s.id === id);
        Object.assign(sport, updated || patch);
        drafts.delete(id);
        saved += 1;
      }
      SportCoachUI.showToast(`Đã lưu thay đổi cho ${saved} môn`);
    } catch (err) {
      SportCoachUI.showToast(`Lưu được ${saved} môn, còn lại chưa lưu được. Vui lòng thử lại.`);
    } finally {
      F.setLoading(button, false);
      render();
    }
  }

  async function undoAll() {
    const ok = await A.confirmDialog({ title: "Hoàn tác mọi thay đổi?", html: "Các thay đổi chưa lưu sẽ bị bỏ.", confirmText: "Hoàn tác", tone: "accent" });
    if (!ok) return;
    drafts.clear();
    render();
    SportCoachUI.showToast("Đã hoàn tác");
  }

  function showTab(name) {
    tab = name;
    document.querySelectorAll("[data-tab]").forEach((t) => t.setAttribute("aria-selected", String(t.dataset.tab === name)));
    render();
  }

  // ======================= Khởi động =======================
  async function load() {
    try {
      [sports, plans, moves] = await Promise.all(["sports", "lessonPlans", "moves"].map((r) => SportCoachAPI.list(r)));
      render();
    } catch (err) {
      SportCoachUI.renderState(root, "error", 'Không tải được cấu hình môn. <button class="btn btn-sm" type="button" id="retry">Thử lại</button>');
      $("retry").addEventListener("click", load);
    }
  }

  document.querySelectorAll("[data-tab]").forEach((t) => t.addEventListener("click", () => showTab(t.dataset.tab)));
  $("save-all").addEventListener("click", saveAll);
  $("undo-all").addEventListener("click", undoAll);
  // Rời trang khi còn thay đổi chưa lưu → trình duyệt hỏi lại
  window.addEventListener("beforeunload", (e) => {
    if (drafts.size) {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  load();
})();

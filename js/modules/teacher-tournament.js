/** SV2 — teacher-tournament (C/R/U): tạo/sửa giải, nhập kết quả → rankings. */
(function () {
  const T = SportCoachTeacher;
  const API = SportCoachAPI;
  const UI = SportCoachUI;
  const FORM = SportCoachForm;
  const esc = T.esc;
  const side = document.getElementById("tn-side");
  const detail = document.getElementById("tn-detail");
  const me = T.me();
  const lv = T.levels(me);
  let tours = [];
  let sports = [];
  let cur = null;
  const sportName = (id) => (sports.find((s) => s.id === id) || {}).name || "";

  function load() {
    return T.load(side, async () => {
      [tours, sports] = await Promise.all(["tournaments", "sports"].map((r) => API.list(r)));
      tours = tours.filter((t) => lv.includes(T.level(t.grade))).sort((a, b) => String(b.eventDate).localeCompare(String(a.eventDate)));
      renderList();
    });
  }

  function renderList() {
    side.innerHTML = `<div class="row-between"><h2 class="card-title">Giải đấu</h2><button class="btn btn-primary btn-sm" type="button" data-new>+ Tạo giải</button></div>` +
      (tours.length ? `<ul class="sv2-list">${tours.map((t) => `<li><button class="sv2-item" type="button" data-id="${t.id}"${cur && cur.id === t.id ? ' aria-current="true"' : ""}>${esc(t.name)}<small>${T.formatDate(t.eventDate)} · ${esc(sportName(t.sportId))}</small>${T.badge(t.status)}</button></li>`).join("")}</ul>`
        : '<div class="state-box empty">Chưa có giải đấu nào. Hãy tạo giải đầu tiên.</div>');
  }

  async function openForm(t) {
    const v = t || { grade: `Khối ${lv[0]}`, status: "upcoming", sportId: T.firstSportId(sports) };
    await T.openModal({
      title: t ? "Sửa giải đấu" : "Tạo giải đấu",
      wide: true,
      body: T.field({ id: "t-name", label: "Tên giải", value: v.name }) +
        `<div class="form-row">${T.field({ id: "t-sport", label: "Môn thể thao", type: "select", options: T.sportOptions(sports, v.sportId), value: v.sportId })}${T.field({ id: "t-grade", label: "Khối lớp", type: "select", options: lv.map((n) => [`Khối ${n}`, `Khối ${n}`]), value: v.grade })}</div>` +
        `<div class="form-row">${T.field({ id: "t-date", label: "Ngày diễn ra", type: "date", value: v.eventDate })}${T.field({ id: "t-status", label: "Trạng thái", type: "select", options: [["upcoming", "Sắp diễn ra"], ["completed", "Hoàn thành"]], value: v.status })}</div>` +
        T.field({ id: "t-loc", label: "Địa điểm (tùy chọn)", value: v.location }),
      onSubmit: async (form) => {
        const g = (id) => form.querySelector(`#${id}`);
        if (!FORM.validate([{ input: g("t-name"), check: (x) => (x.length < 5 ? "Tên giải tối thiểu 5 ký tự." : "") },
          { input: g("t-sport"), check: T.checkSport },
          { input: g("t-date"), check: (x) => (/^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(new Date(x).getTime()) ? "" : "Chọn ngày diễn ra hợp lệ.") }])) return false;
        const body = { name: g("t-name").value.trim(), sportId: Number(g("t-sport").value), grade: g("t-grade").value, eventDate: g("t-date").value, status: g("t-status").value, location: g("t-loc").value.trim() };
        const saved = t ? await API.update("tournaments", t.id, body) : await API.create("tournaments", { ...body, rankings: [] });
        UI.showToast("Đã lưu giải đấu.");
        await load();
        pick(saved.id);
        return true;
      },
    });
  }

  function rowHtml(r, i) {
    const cell = (k, label, ph) => `<td><input class="form-control" data-k="${k}" aria-label="${label} dòng ${i + 1}" value="${esc(r[k])}" placeholder="${ph}" /></td>`;
    return `<tr data-row="${i}"><td>${i + 1}</td>${cell("studentName", "Tên học sinh / đội", "VD: Đội 11A2")}${cell("className", "Lớp", "VD: 11A2")}${cell("result", "Kết quả", "VD: 13.4s hoặc 9 điểm")}<td><button class="btn btn-sm btn-danger" type="button" data-rm="${i}" aria-label="Xóa dòng ${i + 1}">Xóa</button></td></tr>`;
  }

  function pick(id) {
    cur = JSON.parse(JSON.stringify(tours.find((t) => t.id === id)));
    renderList();
    cur.rankings = cur.rankings || [];
    detail.innerHTML = `<article class="card"><div class="row-between"><h2 class="card-title">${esc(cur.name)}</h2><button class="btn btn-sm" type="button" id="tn-edit">Sửa giải</button></div>
      <p>${T.badge(cur.status)} ${T.formatDate(cur.eventDate)} · ${esc(sportName(cur.sportId))} · ${esc(cur.grade)}${cur.location ? ` · ${esc(cur.location)}` : ""}</p></article>
      <article class="card" style="margin-top:1rem"><h2 class="card-title">Kết quả và xếp hạng</h2><div id="tn-rank"></div>
        <div class="modal-actions" style="justify-content:flex-start"><button class="btn btn-sm" type="button" id="tn-add">+ Thêm dòng</button><button class="btn btn-primary" type="button" id="tn-save">Lưu kết quả</button></div></article>`;
    drawRank();
    document.getElementById("tn-edit").addEventListener("click", () => openForm(cur));
    document.getElementById("tn-add").addEventListener("click", () => { syncRows(); cur.rankings.push({ rank: cur.rankings.length + 1, studentName: "", className: "", result: "" }); drawRank(); });
    document.getElementById("tn-save").addEventListener("click", saveRank);
  }

  function drawRank() {
    document.getElementById("tn-rank").innerHTML = cur.rankings.length
      ? `<div class="table-wrap"><table class="table sv2-table"><thead><tr><th>Hạng</th><th>Học sinh / đội</th><th>Lớp</th><th>Kết quả</th><th>Thao tác</th></tr></thead><tbody>${cur.rankings.map(rowHtml).join("")}</tbody></table></div>`
      : '<div class="state-box empty">Chưa có kết quả. Nhấn "+ Thêm dòng" để nhập thứ hạng theo thứ tự từ cao xuống thấp.</div>';
  }

  /** Đọc lại các ô đang nhập vào cur.rankings (giữ nội dung khi thêm/xóa dòng). */
  function syncRows() {
    document.querySelectorAll("#tn-rank tr[data-row]").forEach((tr) => {
      const r = cur.rankings[Number(tr.dataset.row)];
      tr.querySelectorAll("[data-k]").forEach((i) => { r[i.dataset.k] = i.value.trim(); });
    });
  }

  async function saveRank() {
    syncRows();
    let bad = 0;
    document.querySelectorAll("#tn-rank tr[data-row]").forEach((tr) => {
      const r = cur.rankings[Number(tr.dataset.row)];
      tr.querySelectorAll("[data-k]").forEach((i) => {
        const empty = !r[i.dataset.k];
        i.classList.toggle("is-invalid", empty);
        if (empty) bad += 1;
      });
    });
    if (bad) { UI.showToast("Hãy điền đủ tên, lớp và kết quả ở mọi dòng."); return; }
    const rankings = cur.rankings.map((r, i) => ({ rank: i + 1, studentName: r.studentName, className: r.className, result: r.result }));
    const btn = document.getElementById("tn-save");
    FORM.setLoading(btn, true);
    try {
      await API.update("tournaments", cur.id, { rankings });
      UI.showToast("Đã lưu bảng xếp hạng.");
      await load();
      pick(cur.id);
    } catch (_) {
      UI.showToast("Không lưu được. Hãy thử lại.");
      FORM.setLoading(btn, false);
    }
  }

  side.addEventListener("click", (e) => {
    const b = e.target.closest("[data-id],[data-new]");
    if (!b) return;
    if (b.hasAttribute("data-new")) openForm(null); else pick(Number(b.dataset.id));
  });
  detail.addEventListener("click", (e) => {
    const rm = e.target.closest("[data-rm]");
    if (rm) { syncRows(); cur.rankings.splice(Number(rm.dataset.rm), 1); drawRank(); }
  });
  load();
})();

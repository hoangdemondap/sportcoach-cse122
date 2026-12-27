/** SV2 — teacher-move-video (C/R/U/D): quản lý video động tác, tìm kiếm, lọc môn, vô hiệu hóa. */
(function () {
  const T = SportCoachTeacher;
  const API = SportCoachAPI;
  const UI = SportCoachUI;
  const FORM = SportCoachForm;
  const esc = T.esc;
  const list = document.getElementById("mv-list");
  const q = document.getElementById("mv-q");
  const sportSel = document.getElementById("mv-sport");
  const LEVELS = ["Cơ bản", "Trung bình", "Nâng cao"];
  let moves = [];
  let sports = [];
  let plans = [];

  const plain = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").toLowerCase();
  const sportName = (id) => (sports.find((s) => s.id === id) || {}).name || "";

  function load() {
    return T.load(list, async () => {
      [moves, sports, plans] = await Promise.all(["moves", "sports", "lessonPlans"].map((r) => API.list(r)));
      const keep = sportSel.value;
      sportSel.innerHTML = '<option value="">Tất cả môn</option>' + sports.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("");
      sportSel.value = keep;
      render();
    });
  }

  function render() {
    const rows = moves.filter((m) => plain(m.title).includes(plain(q.value.trim())) && (!sportSel.value || String(m.sportId) === sportSel.value));
    if (!rows.length) {
      UI.renderState(list, "empty", moves.length ? "Không có video khớp bộ lọc." : 'Chưa có video động tác. Nhấn "+ Thêm video" để bắt đầu.');
      return;
    }
    list.innerHTML = `<div class="table-wrap"><table class="table"><thead><tr><th>Tên động tác</th><th>Môn</th><th>Mức độ</th><th>Thời lượng</th><th>Công khai</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>${rows.map((m) =>
      `<tr><td>${esc(m.title)}</td><td>${esc(sportName(m.sportId))}</td><td>${esc(m.level)}</td><td>${m.durationSec}s</td><td>${m.isPublic ? "Có" : "Không"}</td><td>${T.badge(m.status)}</td>
      <td><button class="btn btn-sm" type="button" data-a="edit" data-id="${m.id}" aria-label="Sửa ${esc(m.title)}">Sửa</button>
      <button class="btn btn-sm" type="button" data-a="toggle" data-id="${m.id}" aria-label="${m.status === "active" ? "Vô hiệu hóa" : "Kích hoạt"} ${esc(m.title)}">${m.status === "active" ? "Vô hiệu hóa" : "Kích hoạt"}</button>
      <button class="btn btn-sm btn-danger" type="button" data-a="del" data-id="${m.id}" aria-label="Xóa ${esc(m.title)}">Xóa</button></td></tr>`).join("")}</tbody></table></div>`;
  }

  async function openForm(m) {
    const v = m || { level: "Cơ bản", durationSec: 45, isPublic: true, sportId: T.firstSportId(sports) };
    await T.openModal({
      title: m ? "Sửa video động tác" : "Thêm video động tác",
      wide: true,
      body: T.field({ id: "f-title", label: "Tên động tác", value: v.title }) +
        `<div class="form-row">${T.field({ id: "f-sport", label: "Môn thể thao", type: "select", options: T.sportOptions(sports, v.sportId), value: v.sportId })}${T.field({ id: "f-level", label: "Mức độ", type: "select", options: LEVELS.map((x) => [x, x]), value: v.level })}</div>` +
        `<div class="form-row">${T.field({ id: "f-dur", label: "Thời lượng (giây)", type: "number", value: v.durationSec, attrs: 'min="1" max="3600" step="1"' })}${T.field({ id: "f-pub", label: "Hiển thị công khai", type: "select", options: [["true", "Có"], ["false", "Không"]], value: String(v.isPublic) })}</div>` +
        T.field({ id: "f-url", label: "Đường dẫn video", value: v.videoUrl, hint: "VD: ../assets/videos/chay-xuat-phat.mp4 hoặc https://…" }) +
        T.field({ id: "f-points", label: "Các ý chính (mỗi dòng một ý)", type: "textarea", rows: 4, value: (v.keyPoints || []).join("\n") }) +
        T.field({ id: "f-errors", label: "Lỗi thường gặp", type: "textarea", rows: 2, value: v.commonErrors }),
      onSubmit: async (form) => {
        const g = (id) => form.querySelector(`#${id}`);
        const ok = FORM.validate([
          { input: g("f-title"), check: (x) => (x.length < 3 ? "Tên động tác tối thiểu 3 ký tự." : "") },
          { input: g("f-sport"), check: T.checkSport },
          { input: g("f-dur"), check: (x) => (Number.isInteger(Number(x)) && Number(x) >= 1 && Number(x) <= 3600 ? "" : "Nhập số nguyên từ 1 đến 3600.") },
          { input: g("f-url"), check: (x) => (/^(https?:\/\/|\.{1,2}\/)\S+$/.test(x) ? "" : "Nhập đường dẫn http(s) hoặc ../assets/videos/…") },
          { input: g("f-points"), check: (x) => (x ? "" : "Nhập ít nhất một ý chính.") },
        ]);
        if (!ok) return false;
        const body = {
          sportId: Number(g("f-sport").value), title: g("f-title").value.trim(), level: g("f-level").value, durationSec: Number(g("f-dur").value),
          videoUrl: g("f-url").value.trim(), keyPoints: g("f-points").value.split("\n").map((s) => s.trim()).filter(Boolean),
          commonErrors: g("f-errors").value.trim(), isPublic: g("f-pub").value === "true",
        };
        if (m) await API.update("moves", m.id, body);
        else await API.create("moves", { ...body, status: "active" });
        UI.showToast("Đã lưu video động tác.");
        await load();
        return true;
      },
    });
  }

  list.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-a]");
    if (!btn) return;
    const m = moves.find((x) => String(x.id) === btn.dataset.id);
    if (!m) return;
    try {
      if (btn.dataset.a === "edit") await openForm(m);
      if (btn.dataset.a === "toggle") {
        await API.update("moves", m.id, { status: m.status === "active" ? "disabled" : "active" });
        UI.showToast(m.status === "active" ? "Đã vô hiệu hóa video." : "Đã kích hoạt video.");
        await load();
      }
      if (btn.dataset.a === "del") {
        if (plans.some((p) => (p.moveIds || []).includes(m.id))) {
          UI.showToast("Video đang nằm trong giáo án, hãy vô hiệu hóa thay vì xóa.");
          return;
        }
        if (await T.confirmBox(`Xóa video "${m.title}"? Thao tác này không thể hoàn tác.`, "Xóa")) {
          await API.remove("moves", m.id);
          UI.showToast("Đã xóa video.");
          await load();
        }
      }
    } catch (_) {
      UI.showToast("Có lỗi xảy ra. Hãy thử lại.");
    }
  });
  document.getElementById("mv-add").addEventListener("click", () => openForm(null));
  q.addEventListener("input", render);
  sportSel.addEventListener("change", render);
  load();
})();

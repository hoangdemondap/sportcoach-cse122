/**
 * SportCoach — Giới thiệu môn thể thao (pages/visitor-sport-overview.html · SV1 · CRUD: R)
 *
 * 1. Tải song song `sports`, `moves`, `lessonPlans` qua SportCoachAPI.
 * 2. Lọc theo trạng thái (Tất cả / Đang giảng dạy / Tạm ngưng) + tìm theo tên, mô tả, thiết bị.
 * 3. Bấm một thẻ → bảng chi tiết bên phải: mô tả, số tiết/tuần, thiết bị, video công khai.
 *    Mở từ trang chủ với ?sport=<id> thì chọn sẵn môn đó.
 * 4. Trạng thái: đang tải (khung xương), rỗng (không có kết quả → nút Xóa bộ lọc), lỗi (nút Thử lại).
 */
(function () {
  const listEl = document.getElementById("sport-list");
  const detailEl = document.getElementById("sport-detail");
  const countEl = document.getElementById("result-count");
  const searchInput = document.getElementById("sport-search");
  const chips = [...document.querySelectorAll("[data-status]")];

  // Màu minh họa theo mã môn (môn mới chưa có màu thì dùng xanh lá)
  const SWATCH = { ATH: "#C2410C", FTB: "#16A34A", SWM: "#0EA5E9", AER: "#7C3AED" };

  // Dữ liệu sau khi tải + bộ lọc hiện tại
  let sports = [];
  let moves = [];
  let plans = [];
  let filter = { status: "all", keyword: "" };
  let selectedId = Number(new URLSearchParams(window.location.search).get("sport")) || null;

  // Chống chèn HTML khi hiển thị dữ liệu từ API
  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text == null ? "" : String(text);
    return div.innerHTML;
  }

  // Bỏ dấu tiếng Việt để tìm "dien kinh" vẫn ra "Điền kinh"
  function normalize(text) {
    return String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
  }

  function publicMovesOf(sportId) {
    return moves.filter((m) => m.sportId === sportId && m.isPublic && m.status === "active");
  }

  function filteredSports() {
    const keyword = normalize(filter.keyword);
    return sports.filter((s) => {
      const okStatus = filter.status === "all" || s.status === filter.status;
      const okKeyword = !keyword || normalize(`${s.name} ${s.description} ${s.equipment}`).includes(keyword);
      return okStatus && okKeyword;
    });
  }

  // ---------- Vẽ lưới thẻ ----------
  function renderList() {
    const items = filteredSports();
    countEl.textContent = `Tìm thấy ${items.length} / ${sports.length} môn`;

    if (!items.length) {
      listEl.innerHTML = `
        <div class="state-box empty" style="grid-column: 1 / -1">
          Không có môn nào khớp với bộ lọc.
          <button class="btn btn-sm" type="button" data-action="clear-filter">Xóa bộ lọc</button>
        </div>`;
      return;
    }

    listEl.innerHTML = items
      .map((s) => {
        const videoCount = publicMovesOf(s.id).length;
        const planCount = plans.filter((p) => p.sportId === s.id).length;
        const isActive = s.status === "active";
        const selected = s.id === selectedId;
        return `
          <article class="card sport-card ${selected ? "is-selected" : ""}">
            <span class="swatch" style="background: ${SWATCH[s.code] || "#16A34A"}${isActive ? "" : "; opacity: .45"}" aria-hidden="true"></span>
            <div class="sport-card-head">
              <h2 class="card-title" style="margin: 0">${escapeHtml(s.name)}</h2>
              <span class="badge ${isActive ? "badge-success" : "badge-neutral"}">${isActive ? "Đang giảng dạy" : "Tạm ngưng"}</span>
            </div>
            <span class="text-muted">${videoCount} video công khai · ${planCount} giáo án · ${s.periodsPerWeek} tiết/tuần</span>
            <button class="btn btn-sm ${selected ? "btn-primary" : ""}" type="button" data-select="${s.id}" aria-pressed="${selected}">
              ${selected ? "Đang xem" : "Xem chi tiết"}
            </button>
          </article>`;
      })
      .join("");
  }

  // ---------- Vẽ bảng chi tiết ----------
  function renderDetail() {
    const sport = sports.find((s) => s.id === selectedId);
    if (!sport) {
      detailEl.innerHTML = '<p class="text-muted" style="margin: 0">Chọn một môn để xem chi tiết.</p>';
      return;
    }
    const videos = publicMovesOf(sport.id);
    const isActive = sport.status === "active";
    const equipment = String(sport.equipment || "")
      .split(",")
      .map((e) => e.trim())
      .filter(Boolean);

    detailEl.innerHTML = `
      <h2 class="card-title">${escapeHtml(sport.name)}</h2>
      ${isActive ? "" : '<div class="alert alert-warning" style="margin-bottom: 0.75rem">Môn này đang tạm ngưng giảng dạy.</div>'}
      <p class="text-muted">${escapeHtml(sport.description)}</p>
      <h3 class="detail-heading">Thời lượng</h3>
      <p>${sport.periodsPerWeek} tiết mỗi tuần</p>
      <h3 class="detail-heading">Thiết bị sân bãi</h3>
      <div class="chip-group">${equipment.map((e) => `<span class="badge badge-info">${escapeHtml(e)}</span>`).join("") || '<span class="text-muted">Chưa cập nhật</span>'}</div>
      <h3 class="detail-heading">Video động tác công khai</h3>
      ${
        videos.length
          ? `<ul class="detail-videos">${videos
              .map((v) => `<li><a href="./visitor-clip-preview.html?move=${v.id}">${escapeHtml(v.title)}</a><span class="text-muted"> · ${escapeHtml(v.level)}</span></li>`)
              .join("")}</ul>`
          : '<p class="text-muted">Chưa có video công khai cho môn này.</p>'
      }
      <a class="btn btn-accent btn-block" href="./login.html">Đăng nhập để học giáo án</a>`;
  }

  function selectSport(id) {
    selectedId = id;
    renderList();
    renderDetail();
    // Trên điện thoại, bảng chi tiết nằm dưới danh sách → cuộn xuống cho người dùng thấy
    if (window.matchMedia("(max-width: 992px)").matches) detailEl.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ---------- Sự kiện ----------
  listEl.addEventListener("click", (e) => {
    const selectBtn = e.target.closest("[data-select]");
    if (selectBtn) selectSport(Number(selectBtn.dataset.select));
    if (e.target.closest('[data-action="clear-filter"]')) {
      filter = { status: "all", keyword: "" };
      searchInput.value = "";
      chips.forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.status === "all")));
      renderList();
    }
  });

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      filter.status = chip.dataset.status;
      chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
      renderList();
    });
  });

  searchInput.addEventListener("input", () => {
    filter.keyword = searchInput.value.trim();
    renderList();
  });

  // ---------- Tải dữ liệu ----------
  async function load() {
    listEl.setAttribute("aria-busy", "true");
    try {
      [sports, moves, plans] = await Promise.all([
        SportCoachAPI.list("sports"),
        SportCoachAPI.list("moves"),
        SportCoachAPI.list("lessonPlans"),
      ]);
      if (!sports.length) {
        listEl.innerHTML = '<div class="state-box empty" style="grid-column: 1 / -1">Hệ thống chưa có môn thể thao nào.</div>';
        countEl.textContent = "";
        return;
      }
      // Không có ?sport= thì chọn sẵn môn đang giảng dạy đầu tiên
      if (!sports.some((s) => s.id === selectedId)) {
        const firstActive = sports.find((s) => s.status === "active") || sports[0];
        selectedId = firstActive.id;
      }
      renderList();
      renderDetail();
    } catch (error) {
      listEl.innerHTML = `
        <div class="state-box error" role="alert" style="grid-column: 1 / -1">
          Không tải được danh sách môn thể thao.
          <button class="btn btn-sm" type="button" id="retry">Thử lại</button>
        </div>`;
      document.getElementById("retry").addEventListener("click", load);
      detailEl.innerHTML = "";
      countEl.textContent = "";
    } finally {
      listEl.removeAttribute("aria-busy");
    }
  }

  load();
})();

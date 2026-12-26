/**
 * SportCoach — Trang chủ (index.html · SV1)
 *
 * Lấy danh sách môn từ `sports`, chỉ hiện môn đang hoạt động (status "active"),
 * kèm số video (`moves`) và số giáo án (`lessonPlans`) của từng môn.
 * Xử lý đủ 3 trạng thái: đang tải (khung xương trong HTML), rỗng, lỗi (có nút Thử lại).
 */
(function () {
  const list = document.getElementById("sport-list");
  // Màu ô minh họa theo mã môn; môn mới chưa có màu thì dùng xanh lá
  const SWATCH = { ATH: "#C2410C", FTB: "#16A34A", SWM: "#0EA5E9", AER: "#7C3AED" };

  // Chống chèn HTML khi hiển thị dữ liệu từ API
  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text == null ? "" : String(text);
    return div.innerHTML;
  }

  function renderSports(sports, moves, plans) {
    if (!sports.length) {
      list.innerHTML = '<div class="state-box empty" style="grid-column: 1 / -1">Chưa có môn thể thao nào đang mở.</div>';
      return;
    }
    list.innerHTML = sports
      .map((sport) => {
        const videoCount = moves.filter((m) => m.sportId === sport.id).length;
        const planCount = plans.filter((p) => p.sportId === sport.id).length;
        const color = SWATCH[sport.code] || "#16A34A";
        return `
          <a class="card sport-card" href="./pages/visitor-sport-overview.html?sport=${sport.id}">
            <span class="swatch" style="background: ${color}" aria-hidden="true"></span>
            <h3 class="card-title" style="margin: 0.25rem 0 0">${escapeHtml(sport.name)}</h3>
            <span class="text-muted">${videoCount} video · ${planCount} giáo án</span>
            <span class="text-muted">${escapeHtml(sport.description)}</span>
          </a>`;
      })
      .join("");
  }

  async function loadSports() {
    list.setAttribute("aria-busy", "true");
    try {
      // Gọi song song 3 bảng để trang tải nhanh hơn
      const [sports, moves, plans] = await Promise.all([
        SportCoachAPI.list("sports"),
        SportCoachAPI.list("moves"),
        SportCoachAPI.list("lessonPlans"),
      ]);
      renderSports(sports.filter((s) => s.status === "active"), moves, plans);
    } catch (error) {
      list.innerHTML = `
        <div class="state-box error" role="alert" style="grid-column: 1 / -1">
          Không tải được danh sách môn thể thao.
          <button class="btn btn-sm" type="button" id="retry-sports">Thử lại</button>
        </div>`;
      document.getElementById("retry-sports").addEventListener("click", loadSports);
    } finally {
      list.removeAttribute("aria-busy");
    }
  }

  loadSports();
})();

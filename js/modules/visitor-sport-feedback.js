/**
 * SportCoach — Góp ý môn thể thao (pages/visitor-sport-feedback.html · SV1 · CRUD: C/R)
 *
 * TẠO (C): form góp ý → kiểm tra hợp lệ → SportCoachAPI.create("feedbacks", {...})
 *   - Họ tên: không bắt buộc (bỏ trống = "Khách ẩn danh"), nếu nhập thì ≤ 60 ký tự.
 *   - Email: không bắt buộc, nếu nhập phải đúng định dạng.
 *   - Môn: bắt buộc; chọn "Môn khác" thì phải nhập tên môn.
 *   - Nội dung: 20–500 ký tự, có bộ đếm.
 * XEM (R): danh sách `feedbacks`, sắp xếp theo số +1 hoặc mới nhất.
 *   - Nút +1: tăng `votes` qua SportCoachAPI.update; mỗi trình duyệt chỉ +1 một lần cho mỗi góp ý.
 *   - Badge trạng thái: "pending" (hoặc chưa có) = Đang chờ, "received" = Đã tiếp nhận.
 * Trạng thái danh sách: đang tải / rỗng / lỗi (nút Thử lại).
 */
(function () {
  const MIN_LENGTH = 20;
  const MAX_LENGTH = 500;
  const VOTED_KEY = "sportcoach_feedback_votes"; // id các góp ý trình duyệt này đã +1
  const PRIORITY_LABELS = { low: "Thấp", medium: "Trung bình", high: "Cao" };

  const { isValidEmail, validate, setLoading } = window.SportCoachForm;

  const form = document.getElementById("feedback-form");
  const nameInput = document.getElementById("fb-name");
  const emailInput = document.getElementById("fb-email");
  const sportSelect = document.getElementById("fb-sport");
  const otherGroup = document.getElementById("other-group");
  const otherInput = document.getElementById("fb-other");
  const contentInput = document.getElementById("fb-content");
  const countEl = document.getElementById("fb-content-count");
  const submitBtn = document.getElementById("fb-submit");
  const formStatus = document.getElementById("form-status");
  const listEl = document.getElementById("feedback-list");
  const sortChips = [...document.querySelectorAll("[data-sort]")];

  let feedbacks = [];
  let sortBy = "votes";
  let highlightId = null; // góp ý vừa gửi → tô nổi bật

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text == null ? "" : String(text);
    return div.innerHTML;
  }

  function votedIds() {
    try {
      return JSON.parse(localStorage.getItem(VOTED_KEY)) || [];
    } catch (_) {
      return [];
    }
  }

  /** "2026-12-01T09:00:00Z" → "01/12/2026" */
  function formatDate(iso) {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("vi-VN");
  }

  // ---------- Form ----------
  // Hiện ô "Tên môn khác" khi chọn "Môn khác"
  sportSelect.addEventListener("change", () => {
    otherGroup.hidden = sportSelect.value !== "__other";
    if (!otherGroup.hidden) otherInput.focus();
  });

  // Bộ đếm ký tự; chuyển màu cảnh báo khi chưa đủ 20 ký tự
  contentInput.addEventListener("input", () => {
    const length = contentInput.value.trim().length;
    countEl.textContent = `${length}/${MAX_LENGTH}`;
    countEl.style.color = length > 0 && length < MIN_LENGTH ? "var(--danger)" : "";
  });

  function buildRules() {
    const rules = [
      { input: nameInput, check: (v) => (v.length > 60 ? "Họ tên tối đa 60 ký tự." : "") },
      { input: emailInput, check: (v) => (v && !isValidEmail(v) ? "Email không hợp lệ." : "") },
      { input: sportSelect, check: (v) => (v ? "" : "Vui lòng chọn môn thể thao.") },
      {
        input: contentInput,
        check: (v) =>
          !v
            ? "Vui lòng nhập nội dung góp ý."
            : v.length < MIN_LENGTH
              ? `Nội dung cần ít nhất ${MIN_LENGTH} ký tự (hiện có ${v.length}).`
              : v.length > MAX_LENGTH
                ? `Nội dung tối đa ${MAX_LENGTH} ký tự.`
                : "",
      },
    ];
    if (sportSelect.value === "__other") {
      rules.splice(3, 0, { input: otherInput, check: (v) => (v.length < 2 ? "Vui lòng nhập tên môn." : "") });
    }
    return rules;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    formStatus.innerHTML = "";
    if (!validate(buildRules())) return;

    setLoading(submitBtn, true);
    try {
      const priority = form.querySelector('input[name="fb-priority"]:checked').value;
      const created = await SportCoachAPI.create("feedbacks", {
        senderName: nameInput.value.trim() || "Khách ẩn danh",
        email: emailInput.value.trim(),
        sportName: sportSelect.value === "__other" ? otherInput.value.trim() : sportSelect.value,
        suggestion: contentInput.value.trim(),
        priority,
        votes: 0,
        status: "pending",
        createdAt: new Date().toISOString(),
      });

      feedbacks.push(created);
      highlightId = created.id;
      form.reset();
      otherGroup.hidden = true;
      countEl.textContent = `0/${MAX_LENGTH}`;
      formStatus.innerHTML = '<div class="alert alert-success" role="status">Cảm ơn bạn! Góp ý đã được gửi và đang chờ nhà trường tiếp nhận.</div>';
      // Chuyển sang "Mới nhất" để người dùng thấy ngay góp ý vừa gửi ở đầu danh sách
      setSort("newest");
    } catch (error) {
      formStatus.innerHTML = '<div class="alert alert-danger" role="alert">Không gửi được góp ý. Vui lòng thử lại.</div>';
    } finally {
      setLoading(submitBtn, false);
    }
  });

  // ---------- Danh sách ----------
  function sortedFeedbacks() {
    const byNewest = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);
    return [...feedbacks].sort(sortBy === "votes" ? (a, b) => (b.votes || 0) - (a.votes || 0) || byNewest(a, b) : byNewest);
  }

  function renderList() {
    if (!feedbacks.length) {
      listEl.innerHTML = '<div class="state-box empty" style="margin-top: 0.75rem">Chưa có góp ý nào. Hãy là người đầu tiên!</div>';
      return;
    }
    const voted = votedIds();
    listEl.innerHTML = `<ul class="feedback-list">${sortedFeedbacks()
      .map((f) => {
        const received = f.status === "received";
        const hasVoted = voted.includes(f.id);
        return `
          <li class="feedback-item ${f.id === highlightId ? "is-new" : ""}">
            <button class="vote-btn" type="button" data-vote="${f.id}" aria-pressed="${hasVoted}"
                    aria-label="Ủng hộ góp ý về ${escapeHtml(f.sportName)}, hiện có ${f.votes || 0} lượt" ${hasVoted ? "disabled" : ""}>
              <span>+1</span><b>${f.votes || 0}</b>
            </button>
            <div class="feedback-body">
              <div class="feedback-head">
                <b>${escapeHtml(f.sportName)}</b>
                <span class="badge ${received ? "badge-success" : "badge-warning"}">${received ? "Đã tiếp nhận" : "Đang chờ"}</span>
                ${f.priority === "high" ? '<span class="badge badge-danger">Ưu tiên cao</span>' : ""}
              </div>
              <p>${escapeHtml(f.suggestion)}</p>
              <span class="text-muted">${escapeHtml(f.senderName || "Khách ẩn danh")} · ${formatDate(f.createdAt)}${f.priority ? ` · Ưu tiên: ${PRIORITY_LABELS[f.priority] || f.priority}` : ""}</span>
            </div>
          </li>`;
      })
      .join("")}</ul>`;
  }

  function setSort(value) {
    sortBy = value;
    sortChips.forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.sort === value)));
    renderList();
  }

  sortChips.forEach((chip) => chip.addEventListener("click", () => setSort(chip.dataset.sort)));

  // Nút +1
  listEl.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-vote]");
    if (!btn) return;
    const id = Number(btn.dataset.vote);
    const item = feedbacks.find((f) => f.id === id);
    if (!item || votedIds().includes(id)) return;

    btn.disabled = true;
    try {
      const updated = await SportCoachAPI.update("feedbacks", id, { votes: (item.votes || 0) + 1 });
      item.votes = updated ? updated.votes : (item.votes || 0) + 1;
      localStorage.setItem(VOTED_KEY, JSON.stringify([...votedIds(), id]));
      renderList();
      SportCoachUI.showToast("Đã ủng hộ góp ý này. Cảm ơn bạn!");
    } catch (error) {
      btn.disabled = false;
      SportCoachUI.showToast("Không ghi nhận được lượt +1. Vui lòng thử lại.");
    }
  });

  // ---------- Tải dữ liệu ----------
  async function load() {
    listEl.setAttribute("aria-busy", "true");
    try {
      const [items, sports] = await Promise.all([SportCoachAPI.list("feedbacks"), SportCoachAPI.list("sports")]);
      feedbacks = items;

      // Thêm các môn vào ô chọn (trước "Môn khác"), giữ lại lựa chọn nếu bấm Thử lại
      const otherOption = sportSelect.querySelector('option[value="__other"]');
      sportSelect.querySelectorAll("option[data-sport]").forEach((o) => o.remove());
      sports.forEach((s) => {
        const option = document.createElement("option");
        option.value = s.name;
        option.textContent = s.status === "active" ? s.name : `${s.name} (tạm ngưng)`;
        option.dataset.sport = s.id;
        sportSelect.insertBefore(option, otherOption);
      });

      renderList();
    } catch (error) {
      listEl.innerHTML = `
        <div class="state-box error" role="alert" style="margin-top: 0.75rem">
          Không tải được danh sách góp ý.
          <button class="btn btn-sm" type="button" id="retry">Thử lại</button>
        </div>`;
      document.getElementById("retry").addEventListener("click", load);
    } finally {
      listEl.removeAttribute("aria-busy");
    }
  }

  load();
})();

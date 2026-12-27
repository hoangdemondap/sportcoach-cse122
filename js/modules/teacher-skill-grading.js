/** SV2 — teacher-skill-grading (R/U): chấm 3 điểm (0–10) → totalScore, nhận xét, đổi trạng thái hoàn thành. */
(function () {
  const T = SportCoachTeacher;
  const API = SportCoachAPI;
  const UI = SportCoachUI;
  const FORM = SportCoachForm;
  const esc = T.esc;
  const side = document.getElementById("gr-side");
  const detail = document.getElementById("gr-detail");
  const classSel = document.getElementById("gr-class");
  const me = T.me();
  let scores = [];
  let users = {};
  let plans = {};
  let moves = {};
  let tab = "pending";
  let sel = null;

  function load() {
    return T.load(side, async () => {
      const [sc, us, pl, mv] = await Promise.all(["skillScores", "users", "lessonPlans", "moves"].map((r) => API.list(r)));
      scores = sc.filter((s) => s.teacherId === me.id);
      users = Object.fromEntries(us.map((u) => [u.id, u]));
      plans = Object.fromEntries(pl.map((p) => [p.id, p]));
      moves = Object.fromEntries(mv.map((m) => [m.id, m]));
      const keep = classSel.value;
      classSel.innerHTML = '<option value="">Tất cả lớp</option>' + [...new Set(scores.map((s) => (users[s.studentId] || {}).grade).filter(Boolean))].sort().map((c) => `<option>${esc(c)}</option>`).join("");
      classSel.value = keep;
      renderList();
    });
  }

  function renderList() {
    document.querySelectorAll("[data-tab]").forEach((b) => {
      const on = b.dataset.tab === tab;
      b.setAttribute("aria-selected", on);
      b.tabIndex = on ? 0 : -1;
      b.textContent = `${b.dataset.tab === "pending" ? "Đang chờ" : "Hoàn thành"} (${scores.filter((s) => s.status === b.dataset.tab).length})`;
    });
    const rows = scores.filter((s) => s.status === tab && (!classSel.value || (users[s.studentId] || {}).grade === classSel.value));
    if (!rows.length) {
      UI.renderState(side, "empty", tab === "pending" ? "Không còn bài nào đang chờ chấm." : "Chưa có bài nào được chấm.");
      return;
    }
    side.innerHTML = `<ul class="sv2-list">${rows.map((s) => {
      const st = users[s.studentId] || {};
      return `<li><button class="sv2-item" type="button" data-id="${s.id}"${sel && sel.id === s.id ? ' aria-current="true"' : ""}>${esc(st.name)}<small>${esc((plans[s.lessonPlanId] || {}).title)} · ${esc(st.grade)}${s.totalScore != null ? ` · ${s.totalScore}/10` : ""}</small></button></li>`;
    }).join("")}</ul>`;
  }

  const SCORES = [["gr-posture", "Điểm tư thế (0–10)", "postureScore"], ["gr-tech", "Điểm kỹ thuật (0–10)", "techniqueScore"], ["gr-end", "Điểm thể lực (0–10)", "enduranceScore"]];
  const validScore = (x) => (x !== "" && Number.isFinite(Number(x)) && Number(x) >= 0 && Number(x) <= 10 ? "" : "Nhập điểm từ 0 đến 10.");

  function pick(id) {
    sel = scores.find((s) => s.id === id);
    const st = users[sel.studentId] || {};
    const plan = plans[sel.lessonPlanId] || {};
    const firstMove = (plan.moveIds || []).map((i) => moves[i]).find(Boolean);
    renderList();
    detail.innerHTML = `<h2 class="card-title">${esc(st.name)} · ${esc(st.grade)}</h2>
      <p class="text-muted">${esc(plan.title)} ${T.badge(sel.status)}</p>
      ${firstMove ? `<video controls preload="none" style="width:100%;max-width:420px;border-radius:10px" src="${esc(firstMove.videoUrl)}" aria-label="Video mẫu: ${esc(firstMove.title)}"></video>` : ""}
      <form id="gr-form" novalidate style="margin-top:1rem">
        <div class="grid grid-3">${SCORES.map(([id2, label, key]) => T.field({ id: id2, label, type: "number", value: sel[key], attrs: 'min="0" max="10" step="0.1" inputmode="decimal"' })).join("")}</div>
        <p><strong>Điểm trung bình: <span id="gr-avg">–</span></strong></p>
        ${T.field({ id: "gr-comment", label: "Nhận xét", type: "textarea", rows: 3, value: sel.comment, attrs: 'maxlength="300"' })}
        <div class="modal-actions" style="justify-content:flex-start"><button class="btn btn-primary" type="submit">Lưu điểm</button><button class="btn" type="button" id="gr-skip">Bỏ qua</button></div>
      </form>`;
    const form = document.getElementById("gr-form");
    const avg = () => {
      const v = SCORES.map(([i]) => form.querySelector(`#${i}`).value);
      const ok = v.every((x) => !validScore(x));
      document.getElementById("gr-avg").textContent = ok ? `${T.round1(v.reduce((a, b) => a + Number(b), 0) / 3)}/10` : "–";
    };
    form.addEventListener("input", avg);
    avg();
    document.getElementById("gr-skip").addEventListener("click", () => {
      sel = null;
      detail.innerHTML = '<div class="state-box empty">Chọn một học sinh trong danh sách để chấm điểm.</div>';
      renderList();
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const rules = SCORES.map(([i]) => ({ input: form.querySelector(`#${i}`), check: validScore }));
      if (!FORM.validate(rules)) return;
      const val = SCORES.map(([i]) => Number(form.querySelector(`#${i}`).value));
      const btn = form.querySelector("[type=submit]");
      FORM.setLoading(btn, true);
      try {
        await API.update("skillScores", sel.id, {
          postureScore: val[0], techniqueScore: val[1], enduranceScore: val[2], totalScore: T.round1((val[0] + val[1] + val[2]) / 3),
          comment: form.querySelector("#gr-comment").value.trim(), status: "completed", gradedAt: new Date().toISOString(),
        });
        UI.showToast("Đã lưu điểm kỹ thuật.");
        sel = null;
        detail.innerHTML = '<div class="state-box success">Đã lưu. Chọn học sinh tiếp theo để chấm.</div>';
        await load();
      } catch (_) {
        UI.showToast("Không lưu được điểm. Hãy thử lại.");
        FORM.setLoading(btn, false);
      }
    });
  }

  side.addEventListener("click", (e) => {
    const b = e.target.closest("[data-id]");
    if (b) pick(Number(b.dataset.id));
  });
  document.querySelector(".tabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]");
    // Giữ học sinh đang chấm: form bên phải vẫn mở nên đổi tab xong vẫn lưu được, không mất điểm đang nhập
    if (b) { tab = b.dataset.tab; renderList(); }
  });
  classSel.addEventListener("change", renderList);
  load();
})();

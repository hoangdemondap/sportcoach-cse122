/**
 * SportCoach — Học giáo án & Ôn video động tác (pages/student-lesson-view.html · SV1 · CRUD: R)
 * Mục 11 — truyền đạt kiến thức theo 3 cách:
 *   Cách 1: Video động tác điều khiển từng bước — mốc các bước trên thanh thời gian, Bước trước/sau,
 *           lùi 5 giây, tốc độ 0.25x–1.5x, lặp lại một bước (A–B).
 *   Cách 2: Sơ đồ sân tập SVG vẽ từ `fieldZones` — rê chuột / chạm / Tab vào điểm để xem chú thích.
 *   Cách 5: Flashcard lật thẻ + trắc nghiệm nhanh tạo từ `keyPoints` và `commonErrors`.
 * Mục lục giáo án (khởi động / phần chính / thả lỏng) đánh dấu đã học → lưu localStorage,
 * Bảng điều khiển đọc lại để hiện thanh tiến độ.
 * Mở với ?plan=<id> để chọn giáo án; không có thì lấy giáo án mới nhất của khối lớp.
 */
(function () {
  const S = window.SportCoachStudent;
  const { escapeHtml } = S;
  const me = S.currentStudent();
  const SPEEDS = [0.25, 0.5, 1, 1.5];
  const LETTERS = ["A", "B", "C", "D"];

  const root = document.getElementById("lesson-root");
  const planSelect = document.getElementById("plan-select");

  let sports = [];
  let allMoves = [];
  let plans = [];
  let plan = null;
  let planMoves = [];
  let moveIndex = 0;

  function sportOf(id) {
    return sports.find((s) => s.id === id) || { name: "Môn khác", code: "" };
  }

  function shortTitle(title) {
    return String(title).replace(/^Tuần \d+\s*[—-]\s*/, "");
  }

  function shuffle(list) {
    const arr = [...list];
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function progress() {
    return S.getLessonProgress(me.id)[plan.id] || { done: [] };
  }

  // ======================= Bố cục trang =======================
  function renderPage() {
    const sport = sportOf(plan.sportId);
    const phaseKeys = Object.keys(plan.phases || {});
    planMoves = (plan.moveIds || []).map((id) => allMoves.find((m) => m.id === id)).filter(Boolean);
    const hidden = planMoves.filter((m) => m.status !== "active").length;
    planMoves = planMoves.filter((m) => m.status === "active");
    moveIndex = 0;

    document.title = `${shortTitle(plan.title)} — SportCoach`;
    document.getElementById("crumb-plan").textContent = `${sport.name} · Tuần ${plan.week}`;
    document.getElementById("plan-title").textContent = `Tuần ${plan.week}: ${shortTitle(plan.title)}`;
    document.getElementById("plan-meta").innerHTML = `
      <span class="badge badge-accent">${escapeHtml(sport.name)}</span>
      <span class="badge badge-neutral">${plan.durationMinutes} phút</span>
      <span class="badge badge-success">Khối ${escapeHtml(plan.grade)}</span>`;

    root.innerHTML = `
      <div class="lesson-layout">
        <aside class="card toc" aria-labelledby="toc-title">
          <h2 class="card-title" id="toc-title">Mục lục giáo án</h2>
          <p class="text-muted toc-hint">Bấm vào giai đoạn để đánh dấu đã học.</p>
          <ol class="toc-list" id="toc-list"></ol>
          <div class="progress" id="toc-progress" role="progressbar" aria-valuemin="0" aria-valuemax="${phaseKeys.length}" aria-label="Số giai đoạn đã học"><span></span></div>
          <p class="text-muted" id="toc-count"></p>
        </aside>

        <section class="lesson-main" aria-labelledby="video-title">
          <div class="card">
            <div class="row-between">
              <h2 class="card-title" id="video-title"><span class="method-tag">Cách 1</span> Video động tác từng bước</h2>
              ${
                planMoves.length > 1
                  ? `<div class="chip-group" role="group" aria-label="Chọn động tác">${planMoves
                      .map((m, i) => `<button class="chip" type="button" data-move="${i}" aria-pressed="${i === 0}">${escapeHtml(m.title)}</button>`)
                      .join("")}</div>`
                  : ""
              }
            </div>
            <div id="player-area"></div>
            ${hidden ? `<p class="text-muted">${hidden} động tác trong giáo án đang tạm ẩn nên không hiển thị.</p>` : ""}
          </div>
          <div class="lesson-info" id="step-info"></div>
        </section>
      </div>

      <article class="card lesson-section" aria-labelledby="field-title">
        <div class="row-between">
          <h2 class="card-title" id="field-title"><span class="method-tag">Cách 2</span> Sơ đồ sân tập (nhìn từ trên xuống)</h2>
          <p class="field-legend text-muted"><span><i class="dot dot-zone"></i>Điểm cần nhớ</span><span><i class="line-run"></i>Hướng di chuyển</span></p>
        </div>
        <p class="text-muted">Rê chuột, chạm hoặc dùng phím Tab vào từng điểm trên sân để xem chú thích.</p>
        <div id="field-area"></div>
      </article>

      <article class="card lesson-section" aria-labelledby="practice-title">
        <h2 class="card-title" id="practice-title"><span class="method-tag">Cách 5</span> Luyện tập nhanh</h2>
        <div class="practice-grid">
          <div id="flash-area"></div>
          <div id="quiz-area"></div>
        </div>
      </article>

      <div class="lesson-finish">
        <button class="btn btn-primary" type="button" id="finish-btn"></button>
      </div>`;

    renderToc();
    renderPlayer();
    renderField();
    renderFlashcards();
    renderQuiz();

    root.querySelectorAll("[data-move]").forEach((chip) =>
      chip.addEventListener("click", () => {
        moveIndex = Number(chip.dataset.move);
        root.querySelectorAll("[data-move]").forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
        renderPlayer();
      })
    );
    document.getElementById("finish-btn").addEventListener("click", toggleFinish);
  }

  // ======================= Mục lục giáo án =======================
  function renderToc() {
    const keys = Object.keys(plan.phases || {});
    const done = progress().done;
    document.getElementById("toc-list").innerHTML = keys
      .map((key, i) => {
        const text = plan.phases[key];
        const minutes = S.phaseMinutes(text);
        const isDone = done.includes(key);
        return `
          <li>
            <button class="toc-item ${isDone ? "is-done" : ""}" type="button" data-phase="${key}" aria-pressed="${isDone}">
              <span class="toc-num" aria-hidden="true">${isDone ? "✓" : i + 1}</span>
              <span class="toc-body">
                <b>${S.PHASE_LABELS[key] || key}</b>
                <small>${escapeHtml(String(text).replace(/^\d+\s*phút:\s*/, ""))}</small>
              </span>
              ${minutes ? `<span class="toc-min">${minutes}′</span>` : ""}
            </button>
          </li>`;
      })
      .join("");

    const count = keys.filter((k) => done.includes(k)).length;
    const bar = document.getElementById("toc-progress");
    bar.setAttribute("aria-valuenow", count);
    bar.firstElementChild.style.width = `${keys.length ? (count / keys.length) * 100 : 0}%`;
    document.getElementById("toc-count").textContent = `Hoàn thành ${count}/${keys.length}`;

    const finishBtn = document.getElementById("finish-btn");
    const allDone = keys.length && count === keys.length;
    finishBtn.textContent = allDone ? "✓ Đã hoàn thành — bấm để học lại" : "✓ Đánh dấu hoàn thành bài học";
    finishBtn.classList.toggle("btn-primary", !allDone);

    root.querySelectorAll("[data-phase]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const key = btn.dataset.phase;
        const current = progress().done;
        const next = current.includes(key) ? current.filter((k) => k !== key) : [...current, key];
        S.saveLessonProgress(me.id, plan.id, { done: next });
        renderToc();
        root.querySelector(`[data-phase="${key}"]`).focus();
      })
    );
  }

  function toggleFinish() {
    const keys = Object.keys(plan.phases || {});
    const allDone = keys.every((k) => progress().done.includes(k));
    S.saveLessonProgress(me.id, plan.id, { done: allDone ? [] : keys });
    renderToc();
    SportCoachUI.showToast(allDone ? "Đã đặt lại tiến độ. Cùng học lại nhé!" : "Tuyệt vời! Bạn đã hoàn thành bài học này.");
  }

  // ======================= Cách 1: Video từng bước =======================
  function renderPlayer() {
    const area = document.getElementById("player-area");
    const info = document.getElementById("step-info");
    const move = planMoves[moveIndex];
    if (!move) {
      SportCoachUI.renderState(area, "empty", "Giáo án này chưa gắn video động tác nào.");
      info.innerHTML = "";
      return;
    }
    const steps = move.keyPoints || [];

    area.innerHTML = `
      <div class="player" id="player">
        <video id="video" preload="metadata" playsinline aria-label="Video động tác: ${escapeHtml(move.title)}">
          <source src="${escapeHtml(move.videoUrl)}" type="video/mp4" />
        </video>
        <div class="player-overlay" id="player-overlay" hidden></div>
      </div>
      <div class="player-step" id="player-step" aria-hidden="true"></div>
      <div class="timeline" id="timeline">
        <div class="timeline-track" id="timeline-track" role="slider" tabindex="0" aria-label="Thanh thời gian video"
             aria-valuemin="0" aria-valuemax="${move.durationSec}" aria-valuenow="0" aria-valuetext="0 giây">
          <span class="timeline-fill" id="timeline-fill"></span>
        </div>
        ${steps
          .map(
            (s, i) =>
              `<button class="timeline-marker" type="button" data-step="${i}" title="${escapeHtml(s)}" aria-label="Tới bước ${i + 1}: ${escapeHtml(s)}">${i + 1}</button>`
          )
          .join("")}
      </div>
      <div class="player-controls" role="group" aria-label="Điều khiển video">
        <button class="btn btn-sm" type="button" id="prev-step">‹ Bước trước</button>
        <button class="btn btn-sm" type="button" id="back5" aria-label="Lùi 5 giây">⟲ 5s</button>
        <button class="btn btn-accent btn-sm" type="button" id="play-btn" aria-label="Phát video">▶ Phát</button>
        <button class="btn btn-sm" type="button" id="next-step">Bước sau ›</button>
        <span class="text-muted" id="time-label">0:00 / ${S.formatClock(move.durationSec).replace(/^0/, "")}</span>
        <span class="toolbar-spacer"></span>
        <div class="chip-group" role="group" aria-label="Tốc độ phát">
          ${SPEEDS.map((s) => `<button class="chip" type="button" data-speed="${s}" aria-pressed="${s === 1}">${s}x</button>`).join("")}
        </div>
        <button class="chip" type="button" id="loop-btn" aria-pressed="false" title="Lặp đi lặp lại bước đang xem">Lặp bước A–B</button>
      </div>`;

    info.innerHTML = `
      <div class="card step-card">
        <span class="badge badge-info" id="step-badge">Bước 1</span>
        <p id="step-text">${escapeHtml(steps[0] || "")}</p>
        <ol class="mini-steps" id="mini-steps">
          ${steps.map((s, i) => `<li data-mini="${i}">${escapeHtml(s)}</li>`).join("")}
        </ol>
      </div>
      <div class="card error-card">
        <h3>⚠ Lỗi thường gặp</h3>
        <p>${escapeHtml(move.commonErrors || "Giáo viên chưa ghi chú lỗi thường gặp.")}</p>
        <p class="text-muted">Mức độ: ${escapeHtml(move.level || "—")} · Thời lượng ${S.formatClock(move.durationSec)}</p>
      </div>`;

    bindPlayer(move, steps);
  }

  function bindPlayer(move, steps) {
    const video = document.getElementById("video");
    const source = video.querySelector("source");
    const overlay = document.getElementById("player-overlay");
    const playBtn = document.getElementById("play-btn");
    const track = document.getElementById("timeline-track");
    const fill = document.getElementById("timeline-fill");
    const timeLabel = document.getElementById("time-label");
    const stepLabel = document.getElementById("player-step");
    const loopBtn = document.getElementById("loop-btn");
    const markers = [...document.querySelectorAll(".timeline-marker")];
    let duration = move.durationSec || 1;
    let currentStep = -1;
    let looping = false;

    const clock = (t) => S.formatClock(t).replace(/^0(?=\d:)/, "");
    const stepStart = (i) => (duration / steps.length) * i;
    const stepEnd = (i) => (duration / steps.length) * (i + 1);
    const stepAt = (t) => Math.min(steps.length - 1, Math.floor(t / (duration / steps.length)));

    function placeMarkers() {
      markers.forEach((m, i) => {
        m.style.left = `${(stepStart(i) / duration) * 100}%`;
      });
    }

    function showStep(i) {
      if (i === currentStep || !steps.length) return;
      currentStep = i;
      stepLabel.textContent = `Bước ${i + 1}/${steps.length} · ${steps[i]}`;
      document.getElementById("step-badge").textContent = `Bước ${i + 1}/${steps.length}`;
      document.getElementById("step-text").textContent = steps[i];
      markers.forEach((m, k) => m.classList.toggle("is-active", k === i));
      document.querySelectorAll("[data-mini]").forEach((li, k) => li.classList.toggle("is-active", k === i));
    }

    function update() {
      const t = video.currentTime || 0;
      fill.style.width = `${Math.min(100, (t / duration) * 100)}%`;
      timeLabel.textContent = `${clock(t)} / ${clock(duration)}`;
      track.setAttribute("aria-valuenow", Math.round(t));
      track.setAttribute("aria-valuetext", `${Math.round(t)} giây, bước ${stepAt(t) + 1}`);
      showStep(stepAt(t));
    }

    function seek(t) {
      video.currentTime = Math.max(0, Math.min(duration - 0.05, t));
      update();
    }

    function goStep(i) {
      const target = Math.max(0, Math.min(steps.length - 1, i));
      currentStep = -1;
      seek(stepStart(target) + 0.01);
    }

    function setPlaying(isPlaying) {
      playBtn.textContent = isPlaying ? "❚❚ Dừng" : "▶ Phát";
      playBtn.setAttribute("aria-label", isPlaying ? "Dừng video" : "Phát video");
    }

    function showError() {
      overlay.innerHTML = "<b>Không tải được video.</b><span>Bạn vẫn có thể đọc các bước kỹ thuật ở bên dưới.</span>";
      overlay.classList.add("is-error");
      overlay.hidden = false;
      playBtn.disabled = true;
    }

    video.addEventListener("loadedmetadata", () => {
      if (Number.isFinite(video.duration) && video.duration > 0) duration = video.duration;
      track.setAttribute("aria-valuemax", Math.round(duration));
      placeMarkers();
      update();
    });
    video.addEventListener("timeupdate", () => {
      // Lặp A–B: hết bước đang xem thì quay về đầu bước đó
      if (looping && currentStep >= 0 && video.currentTime >= stepEnd(currentStep) - 0.05) {
        video.currentTime = stepStart(currentStep) + 0.01;
      }
      update();
    });
    video.addEventListener("play", () => setPlaying(true));
    video.addEventListener("pause", () => setPlaying(false));
    video.addEventListener("ended", () => setPlaying(false));
    video.addEventListener("error", showError);
    source.addEventListener("error", showError);

    playBtn.addEventListener("click", () => (video.paused ? video.play().catch(() => {}) : video.pause()));
    document.getElementById("back5").addEventListener("click", () => seek(video.currentTime - 5));
    document.getElementById("prev-step").addEventListener("click", () => {
      // Đang ở giữa bước → về đầu bước đó; đang ở đầu bước → lùi một bước
      const t = video.currentTime;
      const i = stepAt(t);
      goStep(t - stepStart(i) > 1 ? i : i - 1);
    });
    document.getElementById("next-step").addEventListener("click", () => goStep(stepAt(video.currentTime) + 1));
    markers.forEach((m) => m.addEventListener("click", () => goStep(Number(m.dataset.step))));

    document.querySelectorAll("[data-speed]").forEach((chip) =>
      chip.addEventListener("click", () => {
        video.playbackRate = Number(chip.dataset.speed);
        document.querySelectorAll("[data-speed]").forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
      })
    );

    loopBtn.addEventListener("click", () => {
      looping = !looping;
      loopBtn.setAttribute("aria-pressed", String(looping));
      SportCoachUI.showToast(looping ? `Đang lặp lại bước ${currentStep + 1}` : "Đã tắt lặp bước");
    });

    // Bấm / kéo trên thanh thời gian để tua; phím ← → tua 5 giây
    function seekFromPointer(e) {
      const rect = track.getBoundingClientRect();
      seek(((e.clientX - rect.left) / rect.width) * duration);
    }
    track.addEventListener("pointerdown", (e) => {
      seekFromPointer(e);
      track.setPointerCapture(e.pointerId);
      track.addEventListener("pointermove", seekFromPointer);
    });
    track.addEventListener("pointerup", () => track.removeEventListener("pointermove", seekFromPointer));
    track.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        seek(video.currentTime + (e.key === "ArrowRight" ? 5 : -5));
      }
    });

    placeMarkers();
    update();
  }

  // ======================= Cách 2: Sơ đồ sân SVG =======================
  function fieldBackground(code) {
    if (code === "ATH") {
      const lanes = [1, 2, 3].map((k) => `<line x1="40" y1="${70 + 90 * k}" x2="960" y2="${70 + 90 * k}" stroke="#fff" stroke-opacity=".7" stroke-width="3"/>`).join("");
      return `
        <rect width="1000" height="500" rx="18" fill="#16a34a"/>
        <rect x="40" y="70" width="920" height="360" fill="#c2410c"/>
        ${lanes}
        <line x1="110" y1="70" x2="110" y2="430" stroke="#fff" stroke-width="6"/>
        <line x1="890" y1="70" x2="890" y2="430" stroke="#fff" stroke-width="6" stroke-dasharray="18 12"/>
        <line x1="500" y1="70" x2="500" y2="430" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-dasharray="6 8"/>
        <text x="60" y="50" class="field-label">XUẤT PHÁT</text>
        <text x="940" y="50" class="field-label" text-anchor="end">ĐÍCH</text>
        <text x="500" y="478" class="field-label" text-anchor="middle">30 m</text>
        <line x1="170" y1="295" x2="820" y2="295" class="run-line" marker-end="url(#arrow)"/>`;
    }
    if (code === "FTB") {
      const stripes = [0, 1, 2, 3, 4].map((k) => `<rect x="${40 + k * 184}" y="40" width="92" height="420" fill="#15803d"/>`).join("");
      return `
        <rect width="1000" height="500" rx="18" fill="#16a34a"/>
        ${stripes}
        <rect x="40" y="40" width="920" height="420" fill="none" stroke="#fff" stroke-width="4"/>
        <line x1="500" y1="40" x2="500" y2="460" stroke="#fff" stroke-width="4"/>
        <circle cx="500" cy="250" r="70" fill="none" stroke="#fff" stroke-width="4"/>
        <rect x="40" y="140" width="130" height="220" fill="none" stroke="#fff" stroke-width="4"/>
        <rect x="830" y="140" width="130" height="220" fill="none" stroke="#fff" stroke-width="4"/>
        <line x1="290" y1="175" x2="700" y2="175" class="run-line" marker-end="url(#arrow)"/>`;
    }
    if (code === "SWM") {
      const ropes = [1, 2, 3, 4].map((k) => `<line x1="40" y1="${40 + 84 * k}" x2="960" y2="${40 + 84 * k}" stroke="#fff" stroke-width="4" stroke-dasharray="14 10"/>`).join("");
      return `
        <rect width="1000" height="500" rx="18" fill="#0369a1"/>
        <rect x="40" y="40" width="920" height="420" fill="#38bdf8"/>
        ${ropes}
        <text x="60" y="30" class="field-label">THÀNH BỂ</text>
        <text x="500" y="490" class="field-label" text-anchor="middle">25 m</text>
        <line x1="250" y1="215" x2="800" y2="215" class="run-line" marker-end="url(#arrow)"/>`;
    }
    return `<rect width="1000" height="500" rx="18" fill="#64748b"/><rect x="40" y="40" width="920" height="420" fill="none" stroke="#fff" stroke-width="4"/>`;
  }

  function renderField() {
    const area = document.getElementById("field-area");
    const zones = plan.fieldZones || [];
    if (!zones.length) {
      SportCoachUI.renderState(area, "empty", "Giáo án này chưa có sơ đồ sân tập.");
      return;
    }
    const sport = sportOf(plan.sportId);
    area.innerHTML = `
      <div class="field-wrap" id="field-wrap">
        <svg class="field-svg" viewBox="0 0 1000 500" role="group" aria-label="Sơ đồ sân ${escapeHtml(sport.name)} với ${zones.length} điểm chú thích">
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" fill="#38bdf8"/>
            </marker>
          </defs>
          ${fieldBackground(sport.code)}
          ${zones
            .map(
              (z, i) => `
            <g class="zone" data-zone="${i}" tabindex="0" role="button" aria-label="Điểm ${i + 1}: ${escapeHtml(z.label)}"
               transform="translate(${z.x * 10} ${z.y * 5})">
              <circle r="30" class="zone-pulse"/>
              <circle r="24" class="zone-dot"/>
              <text class="zone-num" text-anchor="middle" dominant-baseline="central">${i + 1}</text>
            </g>`
            )
            .join("")}
        </svg>
        <div class="field-tooltip" id="field-tooltip" role="status" hidden></div>
      </div>
      <ol class="zone-list">
        ${zones.map((z, i) => `<li><button type="button" class="zone-link" data-zone-link="${i}"><b>${i + 1}</b>${escapeHtml(z.label)}</button></li>`).join("")}
      </ol>`;

    const wrap = document.getElementById("field-wrap");
    const tooltip = document.getElementById("field-tooltip");
    const groups = [...area.querySelectorAll(".zone")];
    const links = [...area.querySelectorAll("[data-zone-link]")];
    let pinned = null;

    function show(i) {
      const z = zones[i];
      groups.forEach((g, k) => g.classList.toggle("is-active", k === i));
      links.forEach((l, k) => l.classList.toggle("is-active", k === i));
      tooltip.innerHTML = `<b>Điểm ${i + 1}</b>${escapeHtml(z.label)}`;
      tooltip.hidden = false;
      // Đặt tooltip theo toạ độ % của điểm; gần mép phải thì lật sang trái
      tooltip.style.left = `${z.x}%`;
      tooltip.style.top = `${z.y}%`;
      tooltip.classList.toggle("flip", z.x > 65);
      tooltip.classList.toggle("below", z.y < 30);
    }

    function hide() {
      if (pinned != null) return show(pinned);
      tooltip.hidden = true;
      groups.forEach((g) => g.classList.remove("is-active"));
      links.forEach((l) => l.classList.remove("is-active"));
    }

    groups.forEach((g, i) => {
      g.addEventListener("mouseenter", () => show(i));
      g.addEventListener("mouseleave", hide);
      g.addEventListener("focus", () => show(i));
      g.addEventListener("blur", hide);
      g.addEventListener("click", () => {
        pinned = pinned === i ? null : i;
        show(i);
      });
      g.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          pinned = pinned === i ? null : i;
          show(i);
        }
      });
    });
    links.forEach((l, i) =>
      l.addEventListener("click", () => {
        pinned = i;
        show(i);
      })
    );
    wrap.addEventListener("click", (e) => {
      if (!e.target.closest(".zone")) {
        pinned = null;
        hide();
      }
    });
  }

  // ======================= Cách 5: Flashcard =======================
  function buildCards() {
    const cards = [];
    planMoves.forEach((m) => {
      (m.keyPoints || []).forEach((kp, i) =>
        cards.push({ front: `${m.title}`, question: `Bước ${i + 1} cần làm gì?`, back: kp })
      );
      if (m.commonErrors) cards.push({ front: m.title, question: "Lỗi thường gặp là gì?", back: m.commonErrors });
    });
    return cards;
  }

  function renderFlashcards() {
    const area = document.getElementById("flash-area");
    const cards = buildCards();
    if (!cards.length) {
      SportCoachUI.renderState(area, "empty", "Chưa có thẻ ôn tập cho giáo án này.");
      return;
    }
    let index = 0;
    let flipped = false;

    area.innerHTML = `
      <h3 class="practice-title">Flashcard ôn động tác</h3>
      <button class="flashcard" type="button" id="flashcard" aria-live="polite">
        <span class="flashcard-inner">
          <span class="face front" id="card-front"></span>
          <span class="face back" id="card-back"></span>
        </span>
      </button>
      <div class="flash-controls">
        <button class="btn btn-sm" type="button" id="card-prev" aria-label="Thẻ trước">‹</button>
        <span class="text-muted" id="card-count"></span>
        <button class="btn btn-sm" type="button" id="card-next" aria-label="Thẻ sau">›</button>
        <span class="toolbar-spacer"></span>
        <button class="btn btn-sm" type="button" id="card-shuffle">Trộn thẻ</button>
      </div>`;

    const cardEl = document.getElementById("flashcard");
    let order = cards.map((_, i) => i);

    function draw() {
      const c = cards[order[index]];
      document.getElementById("card-front").innerHTML = `<small>Thẻ ${index + 1}/${cards.length} · Mặt trước</small><b>${escapeHtml(c.front)}</b><span>${escapeHtml(c.question)}</span><em>Bấm để lật thẻ ↻</em>`;
      document.getElementById("card-back").innerHTML = `<small>Thẻ ${index + 1}/${cards.length} · Mặt sau</small><b>${escapeHtml(c.back)}</b><em>Bấm để lật lại ↻</em>`;
      cardEl.classList.toggle("is-flipped", flipped);
      cardEl.setAttribute("aria-label", flipped ? `Đáp án: ${c.back}. Bấm để lật lại.` : `${c.front}. ${c.question} Bấm để xem đáp án.`);
      document.getElementById("card-count").textContent = `${index + 1} / ${cards.length}`;
    }

    cardEl.addEventListener("click", () => {
      flipped = !flipped;
      draw();
    });
    document.getElementById("card-prev").addEventListener("click", () => {
      index = (index - 1 + cards.length) % cards.length;
      flipped = false;
      draw();
    });
    document.getElementById("card-next").addEventListener("click", () => {
      index = (index + 1) % cards.length;
      flipped = false;
      draw();
    });
    document.getElementById("card-shuffle").addEventListener("click", () => {
      order = shuffle(order);
      index = 0;
      flipped = false;
      draw();
      SportCoachUI.showToast("Đã trộn thứ tự thẻ");
    });
    draw();
  }

  // ======================= Cách 5: Trắc nghiệm nhanh =======================
  function buildQuiz() {
    const questions = [];
    const add = (text, correct, wrongPool) => {
      const wrong = shuffle([...new Set(wrongPool.filter((w) => w && w !== correct))]).slice(0, 3);
      if (wrong.length) questions.push({ text, correct, options: shuffle([correct, ...wrong]) });
    };
    planMoves.forEach((m) => {
      const others = allMoves.filter((o) => o.id !== m.id);
      const kps = m.keyPoints || [];
      if (kps.length) add(`Đâu là bước đầu tiên khi tập “${m.title}”?`, kps[0], [...kps.slice(1), ...others.map((o) => (o.keyPoints || [])[0])]);
      if (m.commonErrors) add(`Đâu là lỗi thường gặp khi tập “${m.title}”?`, m.commonErrors, others.map((o) => o.commonErrors));
      if (kps.length > 1) add(`Ý nào là điểm kỹ thuật của “${m.title}”?`, kps[kps.length - 1], others.flatMap((o) => o.keyPoints || []));
    });
    return shuffle(questions).slice(0, 5);
  }

  function renderQuiz() {
    const area = document.getElementById("quiz-area");
    const questions = buildQuiz();
    if (!questions.length) {
      SportCoachUI.renderState(area, "empty", "Chưa đủ dữ liệu để tạo câu hỏi trắc nghiệm.");
      return;
    }
    let qi = 0;
    let score = 0;

    function drawQuestion() {
      const q = questions[qi];
      area.innerHTML = `
        <h3 class="practice-title">Trắc nghiệm nhanh <span class="text-muted">· Câu ${qi + 1}/${questions.length}</span></h3>
        <p class="quiz-q" id="quiz-q">${escapeHtml(q.text)}</p>
        <div class="quiz-options" role="group" aria-labelledby="quiz-q">
          ${q.options.map((o, i) => `<button class="quiz-option" type="button" data-option="${i}"><b>${LETTERS[i]}.</b> ${escapeHtml(o)}</button>`).join("")}
        </div>
        <p class="quiz-feedback" id="quiz-feedback" aria-live="polite"></p>
        <button class="btn btn-primary btn-sm" type="button" id="quiz-next" hidden>${qi + 1 < questions.length ? "Câu tiếp ›" : "Xem kết quả"}</button>`;

      const buttons = [...area.querySelectorAll("[data-option]")];
      buttons.forEach((btn) =>
        btn.addEventListener("click", () => {
          const chosen = q.options[Number(btn.dataset.option)];
          const right = chosen === q.correct;
          if (right) score += 1;
          buttons.forEach((b) => {
            b.disabled = true;
            if (q.options[Number(b.dataset.option)] === q.correct) b.classList.add("is-correct");
          });
          if (!right) btn.classList.add("is-wrong");
          document.getElementById("quiz-feedback").innerHTML = right
            ? "<b>✓ Chính xác!</b>"
            : `<b>✗ Chưa đúng.</b> Đáp án: ${escapeHtml(q.correct)}`;
          const next = document.getElementById("quiz-next");
          next.hidden = false;
          next.focus();
        })
      );
      document.getElementById("quiz-next").addEventListener("click", () => {
        qi += 1;
        if (qi < questions.length) drawQuestion();
        else drawResult();
      });
    }

    function drawResult() {
      const prev = progress();
      const best = Math.max(score, prev.bestQuiz || 0);
      S.saveLessonProgress(me.id, plan.id, { bestQuiz: best, quizTotal: questions.length });
      const good = score / questions.length >= 0.8;
      area.innerHTML = `
        <h3 class="practice-title">Kết quả trắc nghiệm</h3>
        <div class="quiz-result ${good ? "is-good" : ""}" role="status">
          <span class="score-big">${score}/${questions.length}</span>
          <p>${good ? "Rất tốt! Bạn đã nắm chắc động tác." : "Xem lại video và lật flashcard rồi thử lại nhé."}</p>
          <p class="text-muted">Điểm cao nhất của bạn: ${best}/${questions.length}</p>
        </div>
        <button class="btn btn-sm" type="button" id="quiz-again">↻ Làm lại (đổi thứ tự câu)</button>`;
      document.getElementById("quiz-again").addEventListener("click", renderQuiz);
    }

    drawQuestion();
  }

  // ======================= Tải dữ liệu =======================
  function fillPlanSelect(available) {
    planSelect.innerHTML = available
      .map((p) => `<option value="${p.id}" ${p.id === plan.id ? "selected" : ""}>Tuần ${p.week} · ${escapeHtml(sportOf(p.sportId).name)} (khối ${escapeHtml(p.grade)})</option>`)
      .join("");
    planSelect.disabled = available.length < 2;
  }

  async function load() {
    try {
      [sports, allMoves, plans] = await Promise.all(["sports", "moves", "lessonPlans"].map((r) => SportCoachAPI.list(r)));
      const level = S.gradeLevel(me.grade);
      // Giáo án của khối mình xếp trước, rồi tới các khối khác (để ôn thêm)
      const available = S.openPlans(plans, sports).sort(
        (a, b) => (String(b.grade) === level) - (String(a.grade) === level) || a.week - b.week
      );

      const wanted = Number(new URLSearchParams(window.location.search).get("plan"));
      const requested = plans.find((p) => p.id === wanted);
      if (requested && requested.status !== "active") {
        SportCoachUI.renderState(root, "error", 'Giáo án này đã được giáo viên lưu trữ. <a href="./student-lesson-view.html">Mở giáo án hiện hành</a>');
        return;
      }
      if (requested && !S.isSportOpen(sports, requested.sportId)) {
        SportCoachUI.renderState(
          root,
          "error",
          `Môn ${escapeHtml(sportOf(requested.sportId).name)} đang tạm ngưng nên giáo án này chưa mở được. <a href="./student-lesson-view.html">Mở giáo án hiện hành</a>`
        );
        return;
      }
      plan = requested || S.pickCurrentPlan(available, me.grade);
      if (!plan) {
        SportCoachUI.renderState(root, "empty", "Hiện chưa có giáo án nào đang mở cho bạn.");
        return;
      }
      fillPlanSelect(available);
      renderPage();
    } catch (err) {
      SportCoachUI.renderState(root, "error", 'Không tải được giáo án. <button class="btn btn-sm" type="button" id="retry">Thử lại</button>');
      document.getElementById("retry").addEventListener("click", load);
    }
  }

  planSelect.addEventListener("change", () => {
    plan = plans.find((p) => p.id === Number(planSelect.value));
    history.replaceState(null, "", `?plan=${plan.id}`);
    renderPage();
  });

  load();
})();

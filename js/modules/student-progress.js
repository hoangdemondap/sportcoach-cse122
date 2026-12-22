/**
 * SportCoach — Tiến độ thể lực (pages/student-progress.html · SV1 · CRUD: R)
 * Mục 11 — Cách 3: biểu đồ Canvas tương tác vẽ từ `trainingLogs`.
 *   - Chọn chỉ số (quãng đường / số vòng / thời gian / số buổi), khoảng (4, 8 tuần, cả học kỳ), môn.
 *   - Rê chuột hoặc phím ← → để xem số liệu từng tuần; đường mục tiêu chỉnh được (lưu trên máy).
 *   - Bảng số liệu thay thế cho người dùng trình đọc màn hình.
 * Thêm: biểu đồ cột so với trung bình các bạn khác, nhận xét tự động, huy hiệu thành tích.
 */
(function () {
  const S = window.SportCoachStudent;
  const { escapeHtml, formatNumber: fmt } = S;
  const me = S.currentStudent();
  const $ = (id) => document.getElementById(id);

  const METRICS = {
    distance: { title: "Quãng đường theo tuần (m)", get: (w) => w.distance, format: (v) => `${fmt(v, 0)} m`, goal: 1500 },
    laps: { title: "Số vòng chạy theo tuần", get: (w) => w.laps, format: (v) => `${fmt(v)} vòng`, goal: 4 },
    duration: { title: "Thời gian tập theo tuần (phút)", get: (w) => w.duration / 60, format: (v) => `${fmt(v, 0)} phút`, goal: 8 },
    sessions: { title: "Số buổi tập theo tuần", get: (w) => w.sessions, format: (v) => `${fmt(v, 0)} buổi`, goal: 2 },
  };

  const state = { metric: "distance", range: "8", sport: "all", active: null };
  let sports = [];
  let myLogs = [];
  let otherLogs = [];
  let scores = [];
  let points = [];
  let series = [];

  const canvas = $("main-chart");
  const wrap = $("main-chart-wrap");
  const tooltip = $("chart-tooltip");
  const goalInput = $("goal-input");

  function sportName(id) {
    const sport = sports.find((s) => s.id === Number(id));
    return sport ? sport.name : "Môn khác";
  }

  function goalKey() {
    return `sportcoach_goal_${me.id}_${state.metric}`;
  }

  function getGoal() {
    const saved = Number(localStorage.getItem(goalKey()));
    return saved > 0 ? saved : METRICS[state.metric].goal;
  }

  function filteredLogs() {
    return myLogs.filter((l) => state.sport === "all" || String(l.sportId) === state.sport);
  }

  /** Các tuần cần vẽ: từ tuần đầu có dữ liệu tới tuần hiện tại (tuần không tập = 0) */
  function buildSeries() {
    const weeks = S.weeklyStats(filteredLogs());
    if (!weeks.length) return [];
    const currentWeek = S.weekOf(S.toIsoDate(new Date()));
    for (let w = weeks[weeks.length - 1].week + 1; w <= currentWeek; w += 1) {
      weeks.push({ week: w, distance: 0, laps: 0, duration: 0, sessions: 0 });
    }
    return state.range === "all" ? weeks : weeks.slice(-Number(state.range));
  }

  // ---------- Biểu đồ chính ----------
  function drawMain() {
    const metric = METRICS[state.metric];
    points = S.drawLineChart(canvas, {
      labels: series.map((w) => `T${w.week}`),
      values: series.map(metric.get),
      goal: getGoal(),
      height: 320,
      activeIndex: state.active,
      format: (v) => fmt(v, v < 10 ? 1 : 0),
    });

    if (state.active == null) {
      tooltip.hidden = true;
      return;
    }
    const p = points[state.active];
    const w = series[state.active];
    tooltip.innerHTML = `<b>Tuần ${w.week}: ${metric.format(metric.get(w))}</b><span>${w.sessions} buổi · ${S.formatDuration(w.duration)}</span>`;
    tooltip.style.left = `${p.x}px`;
    tooltip.style.top = `${p.y}px`;
    tooltip.classList.toggle("flip", p.x > wrap.clientWidth - 120);
    tooltip.hidden = false;
  }

  function renderChart() {
    const metric = METRICS[state.metric];
    $("main-chart-title").textContent = metric.title;
    goalInput.value = getGoal();
    series = buildSeries();
    state.active = null;

    if (!series.length) {
      wrap.hidden = true;
      $("chart-summary").innerHTML = "";
      $("data-table").innerHTML = "";
      SportCoachUI.renderState(
        $("chart-state"),
        "empty",
        `Chưa có buổi tập nào${state.sport === "all" ? "" : ` môn ${escapeHtml(sportName(state.sport))}`}. <a href="./student-training-log.html">Ghi nhật ký ngay</a>`
      );
      return;
    }
    $("chart-state").innerHTML = "";
    wrap.hidden = false;
    drawMain();

    const values = series.map(metric.get);
    const total = values.reduce((a, b) => a + b, 0);
    const best = Math.max(...values);
    const bestWeek = series[values.indexOf(best)].week;
    const goal = getGoal();
    const reached = values.filter((v) => v >= goal).length;
    canvas.setAttribute("aria-label", `${metric.title}: ${series.map((w) => `tuần ${w.week} ${metric.format(metric.get(w))}`).join(", ")}. Mục tiêu ${metric.format(goal)} mỗi tuần.`);

    $("chart-summary").innerHTML = [
      ["Tổng cộng", metric.format(total)],
      ["Trung bình/tuần", metric.format(total / series.length)],
      ["Tuần cao nhất", `${metric.format(best)} <small>(T${bestWeek})</small>`],
      ["Đạt mục tiêu", `${reached}/${series.length} tuần`],
    ]
      .map(([label, value]) => `<div class="stat"><span class="stat-label">${label}</span><span class="summary-value">${value}</span></div>`)
      .join("");

    $("data-table").innerHTML = `
      <table>
        <thead><tr><th scope="col">Tuần</th><th scope="col" class="text-right">Quãng đường</th><th scope="col" class="text-right">Số vòng</th><th scope="col" class="text-right">Thời gian</th><th scope="col" class="text-right">Số buổi</th></tr></thead>
        <tbody>${series
          .map(
            (w) =>
              `<tr><th scope="row">Tuần ${w.week}</th><td class="text-right">${fmt(w.distance)} m</td><td class="text-right">${fmt(w.laps)}</td><td class="text-right">${S.formatClock(w.duration)}</td><td class="text-right">${w.sessions}</td></tr>`
          )
          .join("")}</tbody>
      </table>`;
  }

  function bindChart() {
    function nearest(clientX) {
      const x = clientX - canvas.getBoundingClientRect().left;
      let best = 0;
      points.forEach((p, i) => {
        if (Math.abs(p.x - x) < Math.abs(points[best].x - x)) best = i;
      });
      return best;
    }
    canvas.addEventListener("pointermove", (e) => {
      if (!points.length) return;
      const i = nearest(e.clientX);
      if (i !== state.active) {
        state.active = i;
        drawMain();
      }
    });
    canvas.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse" && document.activeElement !== wrap) {
        state.active = null;
        drawMain();
      }
    });
    wrap.addEventListener("focus", () => {
      if (state.active == null && points.length) {
        state.active = points.length - 1;
        drawMain();
      }
    });
    wrap.addEventListener("blur", () => {
      state.active = null;
      drawMain();
    });
    wrap.addEventListener("keydown", (e) => {
      if (!points.length || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      const last = points.length - 1;
      const cur = state.active == null ? last : state.active;
      state.active = e.key === "Home" ? 0 : e.key === "End" ? last : Math.max(0, Math.min(last, cur + (e.key === "ArrowRight" ? 1 : -1)));
      drawMain();
    });

    goalInput.addEventListener("change", () => {
      const v = Number(goalInput.value);
      if (v > 0) {
        localStorage.setItem(goalKey(), String(v));
        SportCoachUI.showToast(`Đã đặt mục tiêu ${METRICS[state.metric].format(v)} mỗi tuần`);
      } else {
        goalInput.value = getGoal();
      }
      renderChart();
    });

    document.querySelectorAll("[data-metric]").forEach((chip) =>
      chip.addEventListener("click", () => {
        state.metric = chip.dataset.metric;
        document.querySelectorAll("[data-metric]").forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
        renderChart();
      })
    );
    document.querySelectorAll("[data-range]").forEach((chip) =>
      chip.addEventListener("click", () => {
        state.range = chip.dataset.range;
        document.querySelectorAll("[data-range]").forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
        renderChart();
      })
    );
    $("sport-select").addEventListener("change", (e) => {
      state.sport = e.target.value;
      renderAll();
    });
  }

  // ---------- So sánh với trung bình ----------
  /** Trung bình mỗi tuần có tập: { distance, sessions } của một danh sách nhật ký */
  function perWeek(logs) {
    const weeks = S.weeklyStats(logs).filter((w) => w.sessions > 0);
    if (!weeks.length) return null;
    return {
      distance: weeks.reduce((a, w) => a + w.distance, 0) / weeks.length,
      sessions: weeks.reduce((a, w) => a + w.sessions, 0) / weeks.length,
    };
  }

  function average(list) {
    const valid = list.filter((v) => v != null);
    return valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
  }

  function renderCompare() {
    const bySport = (l) => state.sport === "all" || String(l.sportId) === state.sport;
    const mine = perWeek(myLogs.filter(bySport));
    const others = [...new Set(otherLogs.map((l) => l.studentId))]
      .map((id) => perWeek(otherLogs.filter((l) => l.studentId === id && bySport(l))))
      .filter(Boolean);
    const graded = (list) => average(list.filter((s) => s.status === "completed").map((s) => s.totalScore));

    S.drawBarChart(
      $("compare-chart"),
      [
        { label: "Quãng đường/tuần", you: mine && mine.distance, avg: average(others.map((o) => o.distance)), format: (v) => fmt(v, 0) },
        { label: "Số buổi/tuần", you: mine && mine.sessions, avg: average(others.map((o) => o.sessions)), format: (v) => fmt(v) },
        {
          label: "Điểm kỹ thuật",
          you: graded(scores.filter((s) => Number(s.studentId) === me.id)),
          avg: graded(scores.filter((s) => Number(s.studentId) !== me.id)),
          format: (v) => fmt(v),
        },
      ],
      260
    );
    $("compare-note").textContent = others.length
      ? `Trung bình tính từ ${others.length} bạn khác có nhật ký${state.sport === "all" ? "" : ` môn ${sportName(state.sport)}`}. Dấu “—” là chưa có dữ liệu.`
      : "Chưa có bạn nào khác ghi nhật ký để so sánh. Dấu “—” là chưa có dữ liệu.";
  }

  // ---------- Nhận xét tự động ----------
  function renderInsight() {
    const box = $("insight");
    const runs = S.completedLogs(filteredLogs())
      .filter((l) => l.distanceMeters > 0 && l.durationSeconds > 0)
      .sort((a, b) => a.date.localeCompare(b.date));
    if (runs.length < 2) {
      box.innerHTML = `
        <span class="insight-label">Nhận xét</span>
        <p class="insight-title">Cần ít nhất 2 buổi tập để nhận xét tiến bộ.</p>
        <p>Hãy ghi thêm nhật ký sau mỗi buổi tập nhé.</p>
        <a class="btn btn-sm insight-btn" href="./student-training-log.html">Ghi nhật ký</a>`;
      return;
    }
    const first = runs[0];
    const last = runs[runs.length - 1];
    const p1 = S.pacePerKm(first.distanceMeters, first.durationSeconds);
    const p2 = S.pacePerKm(last.distanceMeters, last.durationSeconds);
    const paceGain = Math.round(((p1 - p2) / p1) * 100);
    const distGain = Math.round(((last.distanceMeters - first.distanceMeters) / first.distanceMeters) * 100);
    const weeks = S.logWeek(last) - S.logWeek(first) + 1;
    const target = Math.ceil((last.distanceMeters * 1.1) / 50) * 50;

    const title =
      paceGain > 0
        ? `Bạn đã nhanh hơn ${paceGain}% sau ${weeks} tuần`
        : paceGain < 0
          ? `Tốc độ chậm hơn ${Math.abs(paceGain)}% so với buổi đầu`
          : `Tốc độ ổn định sau ${weeks} tuần`;
    box.innerHTML = `
      <span class="insight-label">Nhận xét</span>
      <p class="insight-title">${title}</p>
      <p>Tốc độ từ <b>${S.formatPace(p1)}/km</b> (${S.formatShortDate(first.date)}) ${paceGain >= 0 ? "xuống" : "lên"} <b>${S.formatPace(p2)}/km</b> (${S.formatShortDate(last.date)}).
         Quãng đường mỗi buổi ${distGain >= 0 ? "tăng" : "giảm"} ${Math.abs(distGain)}%.</p>
      <p>Gợi ý buổi tới: chạy khoảng <b>${fmt(target)} m</b> (tăng không quá 10%) và giữ ${Math.max(2, Math.round(runs.length / weeks))} buổi/tuần.</p>`;
  }

  // ---------- Huy hiệu ----------
  function renderBadges() {
    const done = S.completedLogs(myLogs).sort((a, b) => a.date.localeCompare(b.date));
    const badges = [];

    let sum = 0;
    const fiveK = done.find((l) => (sum += Number(l.distanceMeters) || 0) >= 5000);
    const totalDist = done.reduce((a, l) => a + (Number(l.distanceMeters) || 0), 0);
    badges.push({ icon: "5km", color: "green", title: "Tổng 5 km", hit: fiveK, miss: `Còn ${fmt(5000 - totalDist)} m nữa` });

    const oneK = done.find((l) => l.distanceMeters >= 1000);
    badges.push({ icon: "1km", color: "blue", title: "Chạy 1.000 m/buổi", hit: oneK, miss: "Chưa có buổi nào đạt 1.000 m" });

    // 3 tuần liên tiếp có tập
    const weeks = S.weeklyStats(done);
    let run = 0;
    let streakHit = null;
    weeks.forEach((w) => {
      run = w.sessions ? run + 1 : 0;
      if (run >= 3 && !streakHit) streakHit = done.filter((l) => S.logWeek(l) === w.week).pop();
    });
    badges.push({ icon: "×3", color: "orange", title: "3 tuần liên tiếp", hit: streakHit, miss: `Chuỗi hiện tại: ${S.weekStreak(weeks)} tuần` });

    const fast = done.find((l) => l.distanceMeters >= 400 && S.pacePerKm(l.distanceMeters, l.durationSeconds) <= 270);
    const bestPace = Math.min(...done.map((l) => S.pacePerKm(l.distanceMeters, l.durationSeconds) || Infinity));
    badges.push({
      icon: "4'30",
      color: "blue",
      title: "Tốc độ dưới 4'30\"/km",
      hit: fast,
      miss: Number.isFinite(bestPace) ? `Tốt nhất: ${S.formatPace(bestPace)}/km` : "Chưa có dữ liệu",
    });

    badges.push({ icon: "10", color: "green", title: "10 buổi tập", hit: done[9], miss: `Còn ${Math.max(0, 10 - done.length)} buổi nữa` });

    $("badge-grid").innerHTML = badges
      .map(
        (b) => `
        <div class="achv ${b.hit ? "" : "is-locked"}">
          <span class="achv-icon achv-${b.color}" aria-hidden="true">${escapeHtml(b.icon)}</span>
          <b>${escapeHtml(b.title)}</b>
          <span class="text-muted">${b.hit ? `Đạt ngày ${S.formatShortDate(b.hit.date)}` : escapeHtml(b.miss)}</span>
          <span class="sr-only">${b.hit ? "Đã đạt" : "Chưa đạt"}</span>
        </div>`
      )
      .join("");
  }

  function renderAll() {
    renderChart();
    renderCompare();
    renderInsight();
  }

  async function load() {
    SportCoachUI.renderState($("chart-state"), "loading", "Đang tải dữ liệu biểu đồ…");
    wrap.hidden = true;
    try {
      const [allSports, logs, allScores] = await Promise.all(["sports", "trainingLogs", "skillScores"].map((r) => SportCoachAPI.list(r)));
      sports = allSports;
      scores = allScores;
      myLogs = logs.filter((l) => Number(l.studentId) === me.id);
      otherLogs = logs.filter((l) => Number(l.studentId) !== me.id && l.status !== "draft");
      const used = [...new Set(myLogs.map((l) => l.sportId))];
      $("sport-select").innerHTML = `<option value="all">Tất cả môn</option>${used.map((id) => `<option value="${id}">${escapeHtml(sportName(id))}</option>`).join("")}`;
      renderAll();
      renderBadges();
      S.onResize(() => {
        if (series.length) drawMain();
        renderCompare();
      });
    } catch (err) {
      SportCoachUI.renderState($("chart-state"), "error", 'Lỗi khi tải dữ liệu tiến độ. <button class="btn btn-sm" type="button" id="retry">Thử lại</button>');
      $("retry").addEventListener("click", load);
    }
  }

  bindChart();
  load();
})();

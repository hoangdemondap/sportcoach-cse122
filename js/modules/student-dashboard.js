/**
 * SportCoach — Bảng điều khiển Học sinh (pages/student-dashboard.html · SV1 · CRUD: R)
 *
 * Đọc dữ liệu từ Mock API: trainingLogs, lessonPlans, skillScores, sports, users, tournaments.
 * 1. Lời chào + chuỗi tuần tập liên tiếp.
 * 2. 4 ô số liệu: quãng chạy tuần gần nhất, số buổi, điểm kỹ thuật TB, tổng thời gian tập.
 * 3. Biểu đồ Canvas quãng chạy 4 tuần gần nhất.
 * 4. Lịch 7 ngày (có nút chuyển tuần): ngày đã tập, ngày thi đấu.
 * 5. Giáo án tuần này (tiến độ lưu trên máy), điểm kỹ thuật mới nhất, cập nhật gần đây.
 */
(function () {
  const S = window.SportCoachStudent;
  const { escapeHtml } = S;
  const me = S.currentStudent();
  const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

  const statsEl = document.getElementById("stats");
  const chartCanvas = document.getElementById("dash-chart");
  let data = null;
  let calMonday = mondayOf(new Date());

  function mondayOf(date) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d;
  }

  function sportName(id) {
    const sport = data.sports.find((s) => s.id === id);
    return sport ? sport.name : "Môn khác";
  }

  function userName(id) {
    const user = data.users.find((u) => u.id === id);
    return user ? user.name : "Giáo viên";
  }

  // ---------- 1. Lời chào ----------
  function renderGreeting(weeks) {
    // Tên gọi = 2 chữ cuối nếu họ tên từ 3 chữ trở lên ("Nguyễn Minh Anh" → "Minh Anh")
    const words = String(me.name || "bạn").trim().split(/\s+/);
    const firstName = words.slice(words.length >= 3 ? -2 : -1).join(" ");
    document.getElementById("greeting").textContent = `Chào ${firstName}!`;
    const today = new Date().toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });
    document.getElementById("greeting-sub").textContent = `${me.grade ? `Lớp ${me.grade} · ` : ""}${today}`;

    const streak = S.weekStreak(weeks);
    const pill = document.getElementById("streak");
    if (streak >= 2) {
      pill.textContent = `Chuỗi ${streak} tuần tập liên tiếp`;
      pill.hidden = false;
    }
  }

  // ---------- 2. Ô số liệu ----------
  function statCard(label, value, sub, subClass) {
    return `
      <article class="card stat">
        <span class="stat-label">${label}</span>
        <span class="stat-value">${value}</span>
        <span class="stat-sub ${subClass || ""}">${sub}</span>
      </article>`;
  }

  function renderStats(logs, weeks, scores) {
    const last = weeks[weeks.length - 1];
    const prev = weeks[weeks.length - 2];
    const done = S.completedLogs(logs);

    let distSub = "Chưa có buổi tập";
    let distClass = "";
    if (last && prev) {
      const diff = last.distance - prev.distance;
      distSub = `${diff >= 0 ? "+" : "−"}${S.formatNumber(Math.abs(diff))} m so với tuần trước`;
      distClass = diff >= 0 ? "text-up" : "text-down";
    } else if (last) {
      distSub = "Tuần đầu tiên ghi nhật ký";
    }

    const graded = scores.filter((s) => s.status === "completed" && s.totalScore != null);
    const avgScore = graded.length ? graded.reduce((sum, s) => sum + s.totalScore, 0) / graded.length : null;
    const pending = scores.filter((s) => s.status === "pending").length;
    const totalSeconds = done.reduce((sum, l) => sum + (Number(l.durationSeconds) || 0), 0);

    statsEl.innerHTML = [
      statCard(last ? `Quãng chạy tuần ${last.week}` : "Quãng chạy tuần này", `${S.formatNumber(last ? last.distance : 0)} m`, distSub, distClass),
      statCard("Buổi tập đã ghi", done.length, last ? `Tuần gần nhất: ${last.sessions} buổi` : "Bắt đầu ghi nhật ký nhé"),
      statCard(
        "Điểm kỹ thuật TB",
        avgScore == null ? "—" : `<span class="text-primary">${S.formatNumber(avgScore)}</span><small>/10</small>`,
        pending ? `${pending} bài đang chờ chấm` : `${graded.length} bài đã chấm`
      ),
      statCard("Tổng thời gian tập", S.formatDuration(totalSeconds), `Từ ${done.length} buổi tập`),
    ].join("");
  }

  // ---------- 3. Biểu đồ 4 tuần ----------
  function renderChart(weeks) {
    const area = document.getElementById("chart-area");
    const recent = weeks.slice(-4);
    if (!recent.length) {
      SportCoachUI.renderState(area, "empty", 'Chưa có dữ liệu. <a href="./student-training-log.html">Ghi buổi tập đầu tiên</a>');
      return;
    }
    S.drawLineChart(chartCanvas, {
      labels: recent.map((w) => `Tuần ${w.week}`),
      values: recent.map((w) => w.distance),
      height: 240,
      labelLast: true,
      format: (v) => `${S.formatNumber(v, 0)} m`,
    });
    chartCanvas.setAttribute(
      "aria-label",
      `Quãng chạy 4 tuần gần nhất: ${recent.map((w) => `tuần ${w.week} ${S.formatNumber(w.distance)} mét`).join(", ")}`
    );
  }

  // ---------- 4. Lịch 7 ngày ----------
  function renderCalendar() {
    if (!data) return; // chưa tải xong dữ liệu
    const todayIso = S.toIsoDate(new Date());
    const days = WEEKDAYS.map((label, i) => {
      const d = new Date(calMonday);
      d.setDate(d.getDate() + i);
      return { label, iso: S.toIsoDate(d), date: d };
    });
    const end = days[6].date;
    document.getElementById("cal-range").textContent = `${S.formatShortDate(days[0].iso)} – ${S.formatShortDate(days[6].iso)}/${end.getFullYear()}`;

    const events = [];
    document.getElementById("week-cal").innerHTML = days
      .map((day) => {
        const logs = data.logs.filter((l) => l.date === day.iso && l.status !== "draft");
        const games = data.tournaments.filter((t) => t.eventDate === day.iso);
        logs.forEach((l) => events.push({ iso: day.iso, text: `Đã tập ${sportName(l.sportId)} · ${S.formatNumber(l.distanceMeters)} m` }));
        games.forEach((t) => events.push({ iso: day.iso, text: `Thi đấu: ${t.name}` }));
        const parts = [logs.length ? "đã tập" : "", games.length ? "có thi đấu" : ""].filter(Boolean).join(", ");
        return `
          <div class="day-cell ${day.iso === todayIso ? "is-today" : ""} ${logs.length ? "has-log" : ""}"
               aria-label="${day.label} ngày ${S.formatShortDate(day.iso)}${day.iso === todayIso ? " (hôm nay)" : ""}${parts ? `: ${parts}` : ""}">
            <span>${day.label}</span>
            <b>${day.date.getDate()}</b>
            <span class="dots">${logs.length ? '<i class="dot dot-log"></i>' : ""}${games.length ? '<i class="dot dot-event"></i>' : ""}</span>
          </div>`;
      })
      .join("");

    document.getElementById("cal-events").innerHTML = events.length
      ? events.map((e) => `<li><b>${S.formatShortDate(e.iso)}</b> ${escapeHtml(e.text)}</li>`).join("")
      : '<li class="text-muted">Tuần này chưa có buổi tập hay trận đấu nào.</li>';
  }

  function bindCalendar() {
    document.getElementById("cal-prev").addEventListener("click", () => {
      calMonday.setDate(calMonday.getDate() - 7);
      renderCalendar();
    });
    document.getElementById("cal-next").addEventListener("click", () => {
      calMonday.setDate(calMonday.getDate() + 7);
      renderCalendar();
    });
  }

  // ---------- 5a. Giáo án tuần này ----------
  function renderLessonCard() {
    const card = document.getElementById("lesson-card");
    const plan = S.pickCurrentPlan(data.openPlans, me.grade);
    if (!plan) {
      card.innerHTML = `<h2 class="card-title" id="lesson-card-title">Giáo án tuần này</h2>`;
      SportCoachUI.renderState(card.appendChild(document.createElement("div")), "empty", "Giáo viên chưa đăng giáo án cho khối lớp của bạn.");
      return;
    }
    const phases = Object.keys(plan.phases || {});
    const progress = S.getLessonProgress(me.id)[plan.id] || { done: [] };
    const doneCount = phases.filter((k) => progress.done.includes(k)).length;
    const percent = phases.length ? Math.round((doneCount / phases.length) * 100) : 0;
    card.innerHTML = `
      <span class="badge badge-success">Giáo án tuần ${plan.week}</span>
      <h2 class="card-title" id="lesson-card-title">${escapeHtml(plan.title.replace(/^Tuần \d+\s*[—-]\s*/, ""))}</h2>
      <p class="text-muted">${escapeHtml(sportName(plan.sportId))} · ${plan.durationMinutes} phút · ${phases.length} giai đoạn</p>
      <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}" aria-label="Tiến độ học giáo án">
        <span style="width: ${percent}%"></span>
      </div>
      <p class="text-muted">${doneCount === phases.length && phases.length ? "Đã hoàn thành bài học" : `Đã học ${doneCount}/${phases.length} giai đoạn`}</p>
      <a class="btn btn-primary btn-block" href="./student-lesson-view.html?plan=${plan.id}">${doneCount ? "Học tiếp" : "Học ngay"}</a>`;
  }

  // ---------- 5b. Điểm kỹ thuật mới nhất ----------
  function renderScoreCard(scores) {
    const card = document.getElementById("score-card");
    const latest = scores
      .filter((s) => s.status === "completed" && s.totalScore != null)
      .sort((a, b) => new Date(b.gradedAt) - new Date(a.gradedAt))[0];
    const title = '<h2 class="card-title" id="score-card-title">Điểm kỹ thuật mới nhất</h2>';
    if (!latest) {
      card.innerHTML = title;
      SportCoachUI.renderState(card.appendChild(document.createElement("div")), "empty", "Bạn chưa có bài nào được chấm điểm.");
      return;
    }
    const plan = data.plans.find((p) => p.id === latest.lessonPlanId);
    const parts = [
      ["Tư thế", latest.postureScore],
      ["Kỹ thuật", latest.techniqueScore],
      ["Sức bền", latest.enduranceScore],
    ];
    card.innerHTML = `
      ${title}
      <div class="score-head">
        <span class="score-big">${S.formatNumber(latest.totalScore)}</span>
        <div>
          <b>${escapeHtml(plan ? plan.title.replace(/^Tuần \d+\s*[—-]\s*/, "") : "Bài kiểm tra kỹ thuật")}</b>
          <p class="text-muted">${escapeHtml(userName(latest.teacherId))} · ${S.formatShortDate(latest.gradedAt)}</p>
        </div>
      </div>
      <ul class="score-parts">
        ${parts
          .map(
            ([label, value]) => `
          <li><span>${label}</span>
            <span class="progress" aria-hidden="true"><span style="width: ${(Number(value) || 0) * 10}%"></span></span>
            <b>${value == null ? "—" : S.formatNumber(value)}</b></li>`
          )
          .join("")}
      </ul>
      ${latest.comment ? `<blockquote class="score-comment">“${escapeHtml(latest.comment)}”</blockquote>` : ""}`;
  }

  // ---------- 5c. Cập nhật gần đây ----------
  function renderNews(scores) {
    const level = S.gradeLevel(me.grade);
    const items = [];
    data.openPlans
      .filter((p) => String(p.grade) === level)
      .forEach((p) => items.push({ at: p.updatedAt, title: "Giáo án mới", text: p.title, href: `./student-lesson-view.html?plan=${p.id}` }));
    scores
      .filter((s) => s.status === "completed" && s.gradedAt)
      .forEach((s) => items.push({ at: s.gradedAt, title: "Có điểm kỹ thuật", text: `${S.formatNumber(s.totalScore)}/10 từ ${userName(s.teacherId)}` }));
    data.tournaments
      .filter((t) => t.status === "upcoming")
      .forEach((t) => items.push({ at: `${t.eventDate}T07:00:00`, title: "Giải đấu", text: t.name }));
    S.completedLogs(data.logs)
      .slice(-1)
      .forEach((l) => items.push({ at: `${l.date}T18:00:00`, title: "Nhật ký", text: `Bạn đã ghi buổi ${sportName(l.sportId)} ${S.formatNumber(l.distanceMeters)} m` }));

    const list = document.getElementById("news-list");
    const top = items.sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 4);
    list.innerHTML = top.length
      ? top
          .map(
            (n) => `
        <li>
          <p><b>${n.title}:</b> ${n.href ? `<a href="${n.href}">${escapeHtml(n.text)}</a>` : escapeHtml(n.text)}</p>
          <span class="text-muted">${S.timeAgo(n.at)}</span>
        </li>`
          )
          .join("")
      : '<li class="text-muted">Chưa có cập nhật nào.</li>';
  }

  // ---------- Tải dữ liệu ----------
  async function load() {
    try {
      const [sports, plans, allLogs, allScores, users, tournaments] = await Promise.all(
        ["sports", "lessonPlans", "trainingLogs", "skillScores", "users", "tournaments"].map((r) => SportCoachAPI.list(r))
      );
      const logs = allLogs.filter((l) => Number(l.studentId) === me.id).sort((a, b) => a.date.localeCompare(b.date));
      const scores = allScores.filter((s) => Number(s.studentId) === me.id);
      // Môn bị Quản trị tắt: ẩn giáo án và giải sắp tới; điểm, nhật ký và giải đã xong là lịch sử nên vẫn giữ
      const visibleGames = tournaments.filter((t) => t.status === "completed" || S.isSportOpen(sports, t.sportId));
      data = { sports, plans, openPlans: S.openPlans(plans, sports), logs, users, tournaments: visibleGames };

      const weeks = S.weeklyStats(logs);
      renderGreeting(weeks);
      renderStats(logs, weeks, scores);
      renderChart(weeks);
      renderCalendar();
      renderLessonCard();
      renderScoreCard(scores);
      renderNews(scores);
      S.onResize(() => renderChart(weeks));
    } catch (err) {
      SportCoachUI.renderState(
        statsEl,
        "error",
        'Không tải được dữ liệu bảng điều khiển. <button class="btn btn-sm" type="button" id="retry">Thử lại</button>'
      );
      statsEl.classList.remove("grid", "grid-4");
      document.getElementById("retry").addEventListener("click", () => window.location.reload());
    }
  }

  bindCalendar();
  load();
})();

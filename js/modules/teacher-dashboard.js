/** SV2 — teacher-dashboard (R): thống kê, biểu đồ Canvas (Mục 11 – Cách 3), bài chờ chấm, lịch dạy. */
(function () {
  const T = SportCoachTeacher;
  const S = SportCoachStudent;
  const API = SportCoachAPI;
  const esc = T.esc;
  const root = document.getElementById("dash");
  let chart = null;

  function drawChart() {
    const canvas = document.getElementById("dash-chart");
    if (canvas && chart) {
      S.drawLineChart(canvas, { labels: chart.labels, values: chart.values, height: 240, format: (v) => `${S.formatNumber(Math.round(v))} m` });
    }
  }

  function render([users, plans, scores, tours, sched, logs]) {
    const me = T.me();
    const lv = T.levels(me);
    const byId = Object.fromEntries(users.map((u) => [u.id, u]));
    const planById = Object.fromEntries(plans.map((p) => [p.id, p]));
    const students = users.filter((u) => u.role === "student" && lv.includes(T.level(u.grade)));
    const ids = new Set(students.map((s) => s.id));
    const classes = new Set(students.map((s) => s.grade));
    const pending = scores.filter((s) => s.teacherId === me.id && s.status === "pending");
    const upcoming = tours.filter((t) => t.status === "upcoming" && lv.includes(T.level(t.grade)));
    const myPlans = plans.filter((p) => p.teacherId === me.id && p.status === "active");
    const rows = S.weeklyStats(logs.filter((l) => ids.has(l.studentId)));
    chart = { labels: rows.map((r) => `Tuần ${r.week}`), values: rows.map((r) => (r.sessions ? r.distance / r.sessions : 0)) };
    const mySched = sched.filter((s) => s.teacherId === me.id && s.status === "upcoming").sort((a, b) => a.date.localeCompare(b.date));

    const stat = (label, value) => `<article class="card"><div class="stat"><span class="stat-label">${label}</span><span class="stat-value">${value}</span></div></article>`;
    root.innerHTML = `
      <section class="grid grid-4" aria-label="Số liệu nhanh">
        ${stat("Lớp phụ trách", classes.size)}${stat("Giáo án đang dạy", myPlans.length)}${stat("Bài chờ chấm", pending.length)}${stat("Giải sắp tới", upcoming.length)}
      </section>
      <section class="grid grid-2" style="margin-top:1rem">
        <article class="card"><h2 class="card-title">Quãng chạy trung bình mỗi buổi theo tuần</h2>
          ${rows.length ? '<canvas id="dash-chart" role="img" aria-label="Biểu đồ đường quãng chạy trung bình mỗi buổi của học sinh theo tuần"></canvas>' : '<div class="state-box empty">Chưa có nhật ký luyện tập của học sinh.</div>'}
        </article>
        <article class="card"><h2 class="card-title">Bài chờ chấm (${pending.length})</h2>
          ${pending.length ? `<ul class="sv2-list">${pending.slice(0, 5).map((s) => {
            const st = byId[s.studentId] || {};
            return `<li><a class="sv2-item" href="teacher-skill-grading.html">${esc(st.name)}<small>${esc((planById[s.lessonPlanId] || {}).title)} · ${esc(st.grade)}</small></a></li>`;
          }).join("")}</ul>` : '<div class="state-box empty">Không còn bài nào đang chờ chấm.</div>'}
          <p style="margin-top:1rem"><a class="btn btn-primary btn-sm" href="teacher-skill-grading.html">Đi tới chấm điểm</a></p>
        </article>
      </section>
      <article class="card" style="margin-top:1rem"><h2 class="card-title">Lịch dạy sắp tới</h2>
        ${mySched.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>Ngày</th><th>Tiết</th><th>Lớp</th><th>Giáo án</th><th>Địa điểm</th></tr></thead><tbody>${mySched.map((s) =>
          `<tr><td>${T.formatDate(s.date)}</td><td>${esc(s.period)}</td><td>${esc(s.className)}</td><td>${esc((planById[s.lessonPlanId] || {}).title)}</td><td>${esc(s.venue)}</td></tr>`).join("")}</tbody></table></div>`
          : '<div class="state-box empty">Chưa có lịch dạy sắp tới.</div>'}
      </article>`;
    drawChart();
  }

  T.load(root, async () => {
    const data = await Promise.all(["users", "lessonPlans", "skillScores", "tournaments", "schedules", "trainingLogs"].map((r) => API.list(r)));
    render(data);
  });
  S.onResize(drawChart);
})();

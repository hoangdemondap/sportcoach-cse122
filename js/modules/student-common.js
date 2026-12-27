/**
 * SportCoach — Hàm dùng chung cho 4 màn Học sinh (SV1)
 * Dùng ở: student-dashboard, student-lesson-view, student-training-log, student-progress.
 * Gắn vào window.SportCoachStudent.
 *
 * Gồm: định dạng ngày/giờ/tốc độ, gom nhật ký theo tuần, đọc học sinh đang đăng nhập,
 * lưu tiến độ học giáo án (localStorage) và 2 hàm vẽ biểu đồ Canvas (đường + cột).
 */
(function (global) {
  // Thứ Hai của tuần 1 học kỳ — khớp với trường "week" trong dữ liệu mẫu db.json
  const SEMESTER_START = "2026-11-16";
  const DAY_MS = 24 * 60 * 60 * 1000;

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text == null ? "" : String(text);
    return div.innerHTML;
  }

  /** Học sinh đang đăng nhập (main.js đã chặn người chưa đăng nhập / sai vai trò). */
  function currentStudent() {
    const user = SportCoachUI.getSessionUser();
    return { ...user, id: Number(user.id) || 1 };
  }

  /** "10A1" → "10" (khối lớp, dùng để lọc giáo án) */
  function gradeLevel(grade) {
    const match = String(grade || "").match(/\d+/);
    return match ? match[0] : "";
  }

  // ---------- Ngày tháng ----------
  function parseDate(iso) {
    const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
    return new Date(y, m - 1, d);
  }

  /** Date → "2026-12-22" theo giờ máy (không lệch múi giờ như toISOString) */
  function toIsoDate(date) {
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${mm}-${dd}`;
  }

  /** "2026-12-16" → "16/12" */
  function formatShortDate(iso) {
    const d = parseDate(iso);
    return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
  }

  /** Số tuần học kỳ của một ngày (tuần 1 bắt đầu SEMESTER_START) */
  function weekOf(iso) {
    const diff = parseDate(iso) - parseDate(SEMESTER_START);
    return Math.max(1, Math.floor(diff / (7 * DAY_MS)) + 1);
  }

  /** "2 giờ trước", "3 ngày trước"… */
  function timeAgo(iso) {
    const diff = Date.now() - new Date(iso).getTime();
    if (diff < 0) {
      const days = Math.ceil(-diff / DAY_MS);
      return days <= 1 ? "Ngày mai" : `Còn ${days} ngày`;
    }
    const minutes = Math.floor(diff / 60000);
    if (minutes < 60) return `${Math.max(1, minutes)} phút trước`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} giờ trước`;
    const days = Math.floor(hours / 24);
    return days === 1 ? "Hôm qua" : `${days} ngày trước`;
  }

  // ---------- Số, thời gian, tốc độ ----------
  function formatNumber(n, digits) {
    return Number(n || 0).toLocaleString("vi-VN", { maximumFractionDigits: digits == null ? 1 : digits });
  }

  /** 272 → "04:32"; 3725 → "1:02:05" */
  function formatClock(totalSeconds) {
    const s = Math.max(0, Math.round(totalSeconds || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = String(s % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${String(m).padStart(2, "0")}:${sec}`;
  }

  /** "04:32" / "4:32" / "1:02:05" / "95" → số giây; sai định dạng → NaN */
  function parseClock(text) {
    const value = String(text || "").trim();
    if (/^\d+$/.test(value)) return Number(value);
    const match = value.match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/);
    if (!match) return NaN;
    const [, h, m, s] = match;
    if (Number(s) > 59 || (h && Number(m) > 59)) return NaN;
    return Number(h || 0) * 3600 + Number(m) * 60 + Number(s);
  }

  /** 3725 giây → "1 giờ 2 phút" */
  function formatDuration(totalSeconds) {
    const minutes = Math.round((totalSeconds || 0) / 60);
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (!h) return `${m} phút`;
    return m ? `${h} giờ ${m} phút` : `${h} giờ`;
  }

  /** Số giây để chạy 1 km; không đủ dữ liệu → null */
  function pacePerKm(distanceMeters, durationSeconds) {
    if (!distanceMeters || !durationSeconds) return null;
    return durationSeconds / (distanceMeters / 1000);
  }

  /** 320 → 5'20" */
  function formatPace(secPerKm) {
    if (!secPerKm) return "—";
    const s = Math.round(secPerKm);
    return `${Math.floor(s / 60)}'${String(s % 60).padStart(2, "0")}"`;
  }

  // ---------- Nhật ký ----------
  /** Buổi tập đã hoàn thành (bỏ bản nháp) — dùng cho thống kê và biểu đồ */
  function completedLogs(logs) {
    return logs.filter((l) => l.status !== "draft");
  }

  function logWeek(log) {
    return Number(log.week) || weekOf(log.date);
  }

  /**
   * Gom nhật ký theo tuần → [{ week, distance, laps, duration, sessions }] tăng dần theo tuần.
   * Các tuần trống ở giữa được điền 0 để biểu đồ không bị "nhảy cóc".
   */
  function weeklyStats(logs) {
    const byWeek = new Map();
    completedLogs(logs).forEach((log) => {
      const w = logWeek(log);
      const row = byWeek.get(w) || { week: w, distance: 0, laps: 0, duration: 0, sessions: 0 };
      row.distance += Number(log.distanceMeters) || 0;
      row.laps += Number(log.laps) || 0;
      row.duration += Number(log.durationSeconds) || 0;
      row.sessions += 1;
      byWeek.set(w, row);
    });
    if (!byWeek.size) return [];
    const weeks = [...byWeek.keys()];
    const result = [];
    for (let w = Math.min(...weeks); w <= Math.max(...weeks); w += 1) {
      result.push(byWeek.get(w) || { week: w, distance: 0, laps: 0, duration: 0, sessions: 0 });
    }
    return result;
  }

  /**
   * Số tuần liên tiếp có tập, tính ngược từ tuần hiện tại.
   * Tuần hiện tại chưa tập thì chưa tính là đứt chuỗi (tuần chưa kết thúc).
   */
  function weekStreak(weeks) {
    const byWeek = new Map(weeks.map((w) => [w.week, w.sessions]));
    let week = weekOf(toIsoDate(new Date()));
    if (!byWeek.get(week)) week -= 1;
    let streak = 0;
    while (byWeek.get(week) > 0) {
      streak += 1;
      week -= 1;
    }
    return streak;
  }

  // ---------- Tiến độ học giáo án (lưu trên máy) ----------
  function lessonKey(studentId) {
    return `sportcoach_lesson_progress_${studentId}`;
  }

  /** { [planId]: { done: ["warmup", ...], bestQuiz: 4, quizTotal: 5 } } */
  function getLessonProgress(studentId) {
    try {
      return JSON.parse(localStorage.getItem(lessonKey(studentId))) || {};
    } catch (_) {
      return {};
    }
  }

  function saveLessonProgress(studentId, planId, patch) {
    const all = getLessonProgress(studentId);
    all[planId] = { done: [], ...all[planId], ...patch };
    localStorage.setItem(lessonKey(studentId), JSON.stringify(all));
    return all[planId];
  }

  const PHASE_LABELS = { warmup: "Khởi động", main: "Phần chính", cooldown: "Thả lỏng" };

  /** "10 phút: Chạy nhẹ…" → 10 */
  function phaseMinutes(text) {
    const match = String(text || "").match(/(\d+)\s*phút/);
    return match ? Number(match[1]) : null;
  }

  /** Môn học sinh được thấy: chưa bị Quản trị tắt */
  function isSportOpen(sports, sportId) {
    const sport = sports.find((s) => s.id === sportId);
    return !sport || sport.status === "active";
  }

  /** Giáo án học sinh được thấy: đang hoạt động và môn chưa bị Quản trị tắt */
  function openPlans(plans, sports) {
    return plans.filter((p) => p.status === "active" && isSportOpen(sports, p.sportId));
  }

  /** Giáo án hiện hành của học sinh: đang hoạt động, đúng khối lớp, tuần mới nhất */
  function pickCurrentPlan(plans, grade) {
    const active = plans.filter((p) => p.status === "active");
    const level = gradeLevel(grade);
    const mine = active.filter((p) => String(p.grade) === level);
    const pool = mine.length ? mine : active;
    return pool.sort((a, b) => b.week - a.week)[0] || null;
  }

  // ---------- Biểu đồ Canvas ----------
  function cssVar(name, fallback) {
    const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return value || fallback;
  }

  /** Canvas sắc nét trên màn hình độ phân giải cao, rộng theo khung chứa */
  function setupCanvas(canvas, height) {
    const width = Math.max(260, canvas.parentElement.clientWidth);
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    return { ctx, width, height };
  }

  /** Làm tròn trục: 1430 → 2000, 7.3 → 10 */
  function niceMax(value) {
    if (!(value > 0)) return 1;
    const power = 10 ** Math.floor(Math.log10(value));
    const n = value / power;
    const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
    return step * power;
  }

  /**
   * Biểu đồ đường có vùng tô, đường mục tiêu (nét đứt) và điểm đang chọn.
   * opts: { labels, values, goal, height, format(v), activeIndex }
   * Trả về toạ độ các điểm (để trang tự vẽ tooltip khi rê chuột).
   */
  function drawLineChart(canvas, opts) {
    const { ctx, width, height } = setupCanvas(canvas, opts.height || 300);
    const pad = { top: 24, right: 20, bottom: 36, left: 56 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;
    const values = opts.values;
    const max = niceMax(Math.max(...values, opts.goal || 0) * 1.1);
    const format = opts.format || ((v) => formatNumber(v));
    const primary = cssVar("--primary", "#16a34a");
    const muted = cssVar("--text-muted", "#475569");
    const border = cssVar("--border", "#e2e8f0");
    const surface = cssVar("--surface", "#ffffff");

    ctx.font = "12px 'Be Vietnam Pro', system-ui, sans-serif";

    // Lưới ngang + nhãn trục tung
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let i = 0; i <= 4; i += 1) {
      const y = pad.top + plotH - (plotH * i) / 4;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(width - pad.right, y);
      ctx.stroke();
      ctx.fillStyle = muted;
      ctx.fillText(format((max * i) / 4), pad.left - 8, y);
    }

    const step = values.length > 1 ? plotW / (values.length - 1) : 0;
    const points = values.map((v, i) => ({
      x: values.length > 1 ? pad.left + step * i : pad.left + plotW / 2,
      y: pad.top + plotH - (v / max) * plotH,
      value: v,
    }));

    // Nhãn trục hoành
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = muted;
    const every = Math.ceil(values.length / Math.max(1, Math.floor(plotW / 56)));
    points.forEach((p, i) => {
      if (i % every === 0 || i === points.length - 1) ctx.fillText(opts.labels[i], p.x, pad.top + plotH + 10);
    });

    // Đường mục tiêu
    if (opts.goal) {
      const gy = pad.top + plotH - (opts.goal / max) * plotH;
      ctx.save();
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = cssVar("--accent", "#f97316");
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pad.left, gy);
      ctx.lineTo(width - pad.right, gy);
      ctx.stroke();
      ctx.restore();
    }

    if (points.length > 1) {
      // Vùng tô dưới đường
      const gradient = ctx.createLinearGradient(0, pad.top, 0, pad.top + plotH);
      gradient.addColorStop(0, "rgba(22, 163, 74, 0.22)");
      gradient.addColorStop(1, "rgba(22, 163, 74, 0.02)");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(points[0].x, pad.top + plotH);
      points.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.lineTo(points[points.length - 1].x, pad.top + plotH);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = primary;
      ctx.lineWidth = 3;
      ctx.lineJoin = "round";
      ctx.beginPath();
      points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
    }

    // Đường dọc tại điểm đang chọn
    const active = points[opts.activeIndex];
    if (active) {
      ctx.save();
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = primary;
      ctx.beginPath();
      ctx.moveTo(active.x, active.y);
      ctx.lineTo(active.x, pad.top + plotH);
      ctx.stroke();
      ctx.restore();
    }

    points.forEach((p, i) => {
      const isActive = i === opts.activeIndex;
      ctx.beginPath();
      ctx.arc(p.x, p.y, isActive ? 8 : 5, 0, Math.PI * 2);
      ctx.fillStyle = isActive ? primary : surface;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = primary;
      ctx.stroke();
    });

    // Ghi giá trị điểm cuối khi không có điểm nào đang chọn
    const last = points[points.length - 1];
    if (last && opts.activeIndex == null && opts.labelLast) {
      ctx.fillStyle = cssVar("--primary-hover", "#15803d");
      ctx.font = "bold 13px 'Be Vietnam Pro', system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      ctx.fillText(format(last.value), last.x, last.y - 12);
    }

    return points;
  }

  /**
   * Biểu đồ cột nhóm "Bạn" so với "Trung bình". Mỗi nhóm có thang đo riêng
   * (quãng chạy hàng nghìn mét, điểm kỹ thuật thang 10) nên cột được chuẩn hoá theo nhóm.
   * groups: [{ label, you, avg, format(v) }]
   */
  function drawBarChart(canvas, groups, height) {
    const { ctx, width } = setupCanvas(canvas, height || 260);
    const pad = { top: 28, bottom: 40, side: 12 };
    const plotH = (height || 260) - pad.top - pad.bottom;
    const groupW = (width - pad.side * 2) / groups.length;
    const barW = Math.min(48, groupW / 3.2);
    const colors = [cssVar("--primary", "#16a34a"), "#94a3b8"];
    const text = cssVar("--text", "#0f172a");
    const muted = cssVar("--text-muted", "#475569");
    const base = pad.top + plotH;

    ctx.strokeStyle = cssVar("--border", "#e2e8f0");
    ctx.beginPath();
    ctx.moveTo(pad.side, base);
    ctx.lineTo(width - pad.side, base);
    ctx.stroke();

    groups.forEach((g, gi) => {
      const max = Math.max(g.you || 0, g.avg || 0) || 1;
      const center = pad.side + groupW * gi + groupW / 2;
      [g.you, g.avg].forEach((value, bi) => {
        const x = center + (bi === 0 ? -barW - 3 : 3);
        if (value == null) {
          ctx.fillStyle = muted;
          ctx.font = "12px 'Be Vietnam Pro', system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("—", x + barW / 2, base - 8);
          return;
        }
        const h = (value / max) * (plotH - 16);
        ctx.fillStyle = colors[bi];
        ctx.fillRect(x, base - h, barW, h);
        ctx.fillStyle = text;
        ctx.font = "bold 12px 'Be Vietnam Pro', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText(g.format(value), x + barW / 2, base - h - 4);
      });
      ctx.fillStyle = muted;
      ctx.font = "13px 'Be Vietnam Pro', system-ui, sans-serif";
      ctx.textBaseline = "top";
      ctx.fillText(g.label, center, base + 10);
    });
  }

  /** Vẽ lại biểu đồ khi đổi kích thước cửa sổ (gộp nhiều lần gọi liên tiếp) */
  function onResize(callback) {
    let timer = null;
    window.addEventListener("resize", () => {
      clearTimeout(timer);
      timer = setTimeout(callback, 150);
    });
  }

  global.SportCoachStudent = {
    SEMESTER_START,
    PHASE_LABELS,
    escapeHtml,
    currentStudent,
    gradeLevel,
    parseDate,
    toIsoDate,
    formatShortDate,
    weekOf,
    timeAgo,
    formatNumber,
    formatClock,
    parseClock,
    formatDuration,
    pacePerKm,
    formatPace,
    completedLogs,
    logWeek,
    weeklyStats,
    weekStreak,
    getLessonProgress,
    saveLessonProgress,
    phaseMinutes,
    isSportOpen,
    openPlans,
    pickCurrentPlan,
    cssVar,
    drawLineChart,
    drawBarChart,
    onResize,
  };
})(window);

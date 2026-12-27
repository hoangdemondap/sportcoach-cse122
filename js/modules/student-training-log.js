/**
 * SportCoach — Nhật ký luyện tập (pages/student-training-log.html · SV1 · CRUD: C/R/U)
 *
 * Cách 4 (Mục 11): Đồng hồ tập
 *   - Bấm giờ: Bắt đầu / Tạm dừng, Ghi vòng (lưu thời gian từng vòng), Đặt lại.
 *   - Hẹn giờ: đếm ngược 1/3/5/10 phút, hết giờ thì kêu "bíp" + thông báo.
 *   - "Đưa vào nhật ký": điền thời gian và số vòng vào form.
 * Form tạo / sửa `trainingLogs` (SportCoachAPI.create / update) có kiểm tra dữ liệu,
 * lưu "Hoàn thành" hoặc "Nháp". Sau khi lưu: phản hồi nhanh (tốc độ/km, so với buổi trước, lời khuyên).
 * Bảng lịch sử: lọc theo môn, nút Sửa đưa dữ liệu lên form.
 */
(function () {
  const S = window.SportCoachStudent;
  const F = window.SportCoachForm;
  const { escapeHtml } = S;
  const me = S.currentStudent();
  const RING = 2 * Math.PI * 88; // chu vi vòng tròn SVG (r = 88)

  // ---------- Phần tử ----------
  const $ = (id) => document.getElementById(id);
  const display = $("timer-display");
  const sub = $("timer-sub");
  const ring = $("ring-fg");
  const startBtn = $("timer-start");
  const lapBtn = $("timer-lap");
  const useBtn = $("timer-use");
  const lapList = $("lap-list");
  const form = $("log-form");
  const fields = {
    date: $("log-date"),
    sport: $("log-sport"),
    type: $("log-type"),
    distance: $("log-distance"),
    laps: $("log-laps"),
    duration: $("log-duration"),
    effort: $("log-effort"),
    note: $("log-note"),
  };

  let sports = [];
  let logs = [];
  let editingId = null;
  let filterSport = "all";

  // ======================= Cách 4: Đồng hồ =======================
  const timer = {
    mode: "stopwatch",
    running: false,
    elapsed: 0, // ms đã chạy (bấm giờ) hoặc ms đã đếm (hẹn giờ)
    startedAt: 0,
    total: 3 * 60 * 1000, // tổng thời gian hẹn giờ
    laps: [], // ms tại mỗi lần ghi vòng
    frame: null,
  };

  function now() {
    return timer.elapsed + (timer.running ? performance.now() - timer.startedAt : 0);
  }

  /** 272180 ms → "04:32" + ".18" */
  function splitClock(ms) {
    const total = Math.max(0, ms);
    const cs = Math.floor((total % 1000) / 10);
    return { main: S.formatClock(Math.floor(total / 1000)), cs: `.${String(cs).padStart(2, "0")}` };
  }

  function drawTimer() {
    const t = now();
    if (timer.mode === "timer") {
      const left = Math.max(0, timer.total - t);
      const { main, cs } = splitClock(left);
      display.innerHTML = `${main}<small>${cs}</small>`;
      ring.style.strokeDashoffset = RING * (1 - left / timer.total);
      if (timer.running && left <= 0) finishCountdown();
    } else {
      const { main, cs } = splitClock(t);
      display.innerHTML = `${main}<small>${cs}</small>`;
      ring.style.strokeDashoffset = RING * (1 - (t % 60000) / 60000); // 1 vòng tròn = 1 phút
      if (timer.running) sub.textContent = `Vòng ${timer.laps.length + 1} · đang chạy`;
    }
    if (timer.running) timer.frame = requestAnimationFrame(drawTimer);
  }

  function setRunning(run) {
    if (run === timer.running) return;
    if (run) {
      timer.startedAt = performance.now();
      timer.running = true;
      timer.frame = requestAnimationFrame(drawTimer);
    } else {
      timer.elapsed = now();
      timer.running = false;
      cancelAnimationFrame(timer.frame);
      drawTimer();
    }
    startBtn.innerHTML = run ? "❚❚ Tạm dừng" : timer.elapsed > 0 ? "▶ Tiếp tục" : "▶ Bắt đầu";
    startBtn.classList.toggle("btn-primary", !run);
    startBtn.classList.toggle("btn-accent", run);
    lapBtn.disabled = !run || timer.mode !== "stopwatch";
    useBtn.disabled = timer.elapsed <= 0 && !run;
    if (!run && timer.elapsed > 0) sub.textContent = "Đã tạm dừng";
    $("timer-status").textContent = run ? "Đồng hồ đang chạy" : "Đồng hồ đã dừng";
  }

  function resetTimer() {
    setRunning(false);
    timer.elapsed = 0;
    timer.laps = [];
    lapList.innerHTML = "";
    startBtn.innerHTML = "▶ Bắt đầu";
    useBtn.disabled = true;
    sub.textContent = timer.mode === "timer" ? `Hẹn giờ ${timer.total / 60000} phút` : "Sẵn sàng";
    drawTimer();
  }

  function finishCountdown() {
    timer.elapsed = timer.total;
    setRunning(false);
    sub.textContent = "Hết giờ!";
    SportCoachUI.showToast("⏰ Hết giờ! Nghỉ 1 phút rồi tập tiếp nhé.");
    beep();
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  }

  /** Tiếng "bíp" 3 lần bằng Web Audio (không cần file âm thanh) */
  function beep() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      [0, 0.35, 0.7].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.25, ctx.currentTime + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.25);
        osc.connect(gain).connect(ctx.destination);
        osc.start(ctx.currentTime + offset);
        osc.stop(ctx.currentTime + offset + 0.25);
      });
    } catch (_) {
      /* trình duyệt không hỗ trợ âm thanh — đã có thông báo chữ */
    }
  }

  function recordLap() {
    const t = now();
    const prev = timer.laps[timer.laps.length - 1] || 0;
    timer.laps.push(t);
    const lapTimes = timer.laps.map((x, i) => x - (timer.laps[i - 1] || 0));
    const best = Math.min(...lapTimes);
    lapList.innerHTML = lapTimes
      .map((ms, i) => {
        const { main, cs } = splitClock(ms);
        return `<li class="${ms === best && lapTimes.length > 1 ? "is-best" : ""}"><span>Vòng ${i + 1}${ms === best && lapTimes.length > 1 ? " · nhanh nhất" : ""}</span><b>${main}${cs}</b></li>`;
      })
      .reverse()
      .join("");
    $("timer-status").textContent = `Vòng ${timer.laps.length}: ${splitClock(t - prev).main}`;
  }

  function useTimerResult() {
    const seconds = Math.round(now() / 1000);
    if (seconds <= 0) return;
    fields.duration.value = S.formatClock(seconds);
    if (timer.mode === "stopwatch" && timer.laps.length) fields.laps.value = timer.laps.length;
    F.clearFieldError(fields.duration);
    fields.duration.scrollIntoView({ behavior: "smooth", block: "center" });
    fields.distance.focus({ preventScroll: true });
    SportCoachUI.showToast(`Đã điền thời gian ${S.formatClock(seconds)} vào nhật ký`);
  }

  function setMode(mode) {
    timer.mode = mode;
    document.querySelectorAll("[data-mode]").forEach((tab) => tab.setAttribute("aria-selected", String(tab.dataset.mode === mode)));
    $("timer-presets").hidden = mode !== "timer";
    lapList.hidden = mode !== "stopwatch";
    resetTimer();
  }

  function bindTimer() {
    ring.style.strokeDasharray = RING;
    startBtn.addEventListener("click", () => {
      if (timer.mode === "timer" && timer.elapsed >= timer.total) resetTimer();
      setRunning(!timer.running);
    });
    lapBtn.addEventListener("click", recordLap);
    $("timer-reset").addEventListener("click", resetTimer);
    useBtn.addEventListener("click", useTimerResult);
    document.querySelectorAll("[data-mode]").forEach((tab) => tab.addEventListener("click", () => setMode(tab.dataset.mode)));
    document.querySelectorAll("[data-minutes]").forEach((chip) =>
      chip.addEventListener("click", () => {
        timer.total = Number(chip.dataset.minutes) * 60000;
        document.querySelectorAll("[data-minutes]").forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
        resetTimer();
      })
    );
    resetTimer();
  }

  // ======================= Form nhật ký =======================
  function sportName(id) {
    const sport = sports.find((s) => s.id === Number(id));
    return sport ? sport.name : "Môn khác";
  }

  function todayIso() {
    return S.toIsoDate(new Date());
  }

  /** Sửa buổi tập cũ của môn đã tạm ngưng: thêm tạm môn đó vào ô chọn để không phải đổi sang môn khác */
  function addPausedSport(id) {
    if (fields.sport.querySelector(`option[value="${id}"]`)) return;
    fields.sport.insertAdjacentHTML("beforeend", `<option value="${id}" data-paused>${escapeHtml(sportName(id))} (tạm ngưng)</option>`);
  }

  function resetForm() {
    const paused = fields.sport.querySelector("[data-paused]");
    if (paused) paused.remove(); // buổi tập mới không ghi cho môn đã tạm ngưng
    const keepSport = fields.sport.value; // giữ môn vừa chọn cho buổi ghi tiếp theo
    form.reset();
    editingId = null;
    fields.sport.value = keepSport;
    fields.date.value = todayIso();
    fields.effort.value = 6;
    updateEffort();
    updateNoteCount();
    Object.values(fields).forEach((input) => F.clearFieldError(input));
    $("form-title").textContent = "Ghi buổi tập";
    $("edit-badge").hidden = true;
    $("cancel-edit").hidden = true;
    $("save-btn").textContent = "Lưu buổi tập";
  }

  function updateEffort() {
    const v = Number(fields.effort.value);
    $("effort-out").innerHTML = `<b>${v}</b>/10`;
    fields.effort.style.setProperty("--fill", `${((v - 1) / 9) * 100}%`);
  }

  function updateNoteCount() {
    $("note-count").textContent = `${fields.note.value.length}/200`;
  }

  function validateForm() {
    const today = todayIso();
    return F.validate([
      {
        input: fields.date,
        check: (v) => (!v ? "Vui lòng chọn ngày tập." : v > today ? "Không ghi nhật ký cho ngày trong tương lai." : ""),
      },
      { input: fields.sport, check: (v) => (!v ? "Vui lòng chọn môn." : "") },
      {
        input: fields.distance,
        check: (v) => {
          const n = Number(v);
          if (v === "") return "Vui lòng nhập quãng đường.";
          if (!Number.isFinite(n) || n <= 0) return "Quãng đường phải là số dương.";
          if (n > 42195) return "Quãng đường tối đa 42.195 m (1 marathon).";
          return "";
        },
      },
      {
        input: fields.laps,
        check: (v) => {
          if (v === "") return "";
          const n = Number(v);
          if (!Number.isFinite(n) || n < 0) return "Số vòng không được âm.";
          if (n > 200) return "Số vòng tối đa là 200.";
          if (!Number.isInteger(n * 2)) return "Số vòng chỉ lẻ tới nửa vòng (VD: 2.5).";
          return "";
        },
      },
      {
        input: fields.duration,
        check: (v) => {
          if (!v) return "Vui lòng nhập thời gian tập.";
          const s = S.parseClock(v);
          if (!Number.isFinite(s)) return "Nhập theo dạng phút:giây, VD 04:32.";
          if (s <= 0) return "Thời gian phải lớn hơn 0.";
          if (s > 5 * 3600) return "Thời gian tối đa 5 giờ.";
          return "";
        },
      },
      { input: fields.note, check: (v) => (v.length > 200 ? "Ghi chú tối đa 200 ký tự." : "") },
    ]);
  }

  function readForm(status) {
    const date = fields.date.value;
    return {
      studentId: me.id,
      sportId: Number(fields.sport.value),
      date,
      week: S.weekOf(date),
      type: fields.type.value,
      distanceMeters: Number(fields.distance.value),
      laps: fields.laps.value === "" ? 0 : Number(fields.laps.value),
      durationSeconds: S.parseClock(fields.duration.value),
      effort: Number(fields.effort.value),
      note: fields.note.value.trim(),
      status,
      updatedAt: new Date().toISOString(),
    };
  }

  async function save(status) {
    if (!validateForm()) return;
    const button = status === "draft" ? $("draft-btn") : $("save-btn");
    const payload = readForm(status);
    F.setLoading(button, true);
    try {
      let saved;
      if (editingId != null) {
        saved = await SportCoachAPI.update("trainingLogs", editingId, payload);
        logs = logs.map((l) => (l.id === editingId ? saved : l));
      } else {
        saved = await SportCoachAPI.create("trainingLogs", payload);
        logs.push(saved);
      }
      SportCoachUI.showToast(status === "draft" ? "Đã lưu nháp buổi tập." : editingId != null ? "Đã cập nhật buổi tập." : "Đã lưu buổi tập vào nhật ký!");
      if (status === "draft") $("quick-feedback").hidden = true;
      else showFeedback(saved);
      resetForm();
      renderHistory();
    } catch (err) {
      SportCoachUI.showToast("Lưu không thành công. Vui lòng thử lại.");
    } finally {
      F.setLoading(button, false);
    }
  }

  /** Phản hồi nhanh sau buổi tập: tốc độ, so với buổi trước cùng môn, lời khuyên theo mức gắng sức */
  function showFeedback(log) {
    const box = $("quick-feedback");
    const pace = S.pacePerKm(log.distanceMeters, log.durationSeconds);
    const previous = S.completedLogs(logs)
      .filter((l) => l.id !== log.id && l.sportId === log.sportId && l.date <= log.date)
      .sort((a, b) => b.date.localeCompare(a.date))[0];

    let compare = "Đây là buổi đầu tiên của môn này — cứ giữ nhịp đều nhé.";
    let trendUp = true;
    if (previous) {
      const prevPace = S.pacePerKm(previous.distanceMeters, previous.durationSeconds);
      if (pace && prevPace) {
        const diff = Math.round(((prevPace - pace) / prevPace) * 100);
        trendUp = diff >= 0;
        compare =
          diff === 0
            ? `Tốc độ giữ nguyên so với buổi ${S.formatShortDate(previous.date)}.`
            : `${diff > 0 ? "Nhanh hơn" : "Chậm hơn"} ${Math.abs(diff)}% so với buổi ${S.formatShortDate(previous.date)} (${S.formatPace(prevPace)}/km).`;
      }
    }
    const advice =
      log.effort >= 9
        ? "Gắng sức rất cao: nghỉ ngơi, uống nước và giãn cơ 10 phút. Buổi sau nên tập nhẹ hơn."
        : log.effort <= 3
          ? "Buổi tập còn nhẹ: lần sau có thể tăng khoảng 10% quãng đường."
          : "Mức gắng sức vừa phải: mỗi tuần chỉ nên tăng tối đa 10% quãng đường.";

    box.className = `quick-feedback ${trendUp ? "" : "is-down"}`;
    box.innerHTML = `
      <span class="feedback-icon" aria-hidden="true">${trendUp ? "↗" : "↘"}</span>
      <div>
        <b>Phản hồi nhanh</b>
        <p>Tốc độ trung bình <b>${S.formatPace(pace)}/km</b> · ${S.formatNumber(log.distanceMeters)} m trong ${S.formatClock(log.durationSeconds)}. ${compare}</p>
        <p class="text-muted">${advice}</p>
      </div>`;
    box.hidden = false;
  }

  function startEdit(id) {
    const log = logs.find((l) => l.id === id);
    if (!log) return;
    resetForm();
    editingId = id;
    fields.date.value = log.date;
    addPausedSport(log.sportId);
    fields.sport.value = log.sportId;
    if (log.type) fields.type.value = log.type;
    fields.distance.value = log.distanceMeters;
    fields.laps.value = log.laps;
    fields.duration.value = S.formatClock(log.durationSeconds);
    fields.effort.value = log.effort || 6;
    fields.note.value = log.note || "";
    updateEffort();
    updateNoteCount();
    $("form-title").textContent = `Sửa buổi tập ${S.formatShortDate(log.date)}`;
    $("edit-badge").hidden = false;
    $("cancel-edit").hidden = false;
    $("save-btn").textContent = "Cập nhật";
    form.scrollIntoView({ behavior: "smooth", block: "start" });
    fields.distance.focus({ preventScroll: true });
  }

  function bindForm() {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      save("completed");
    });
    $("draft-btn").addEventListener("click", () => save("draft"));
    $("cancel-edit").addEventListener("click", resetForm);
    fields.effort.addEventListener("input", updateEffort);
    fields.note.addEventListener("input", updateNoteCount);
    fields.date.max = todayIso();
    // Gõ "0432" tự thành "04:32"
    fields.duration.addEventListener("blur", () => {
      const v = fields.duration.value.trim();
      if (/^\d{3,4}$/.test(v)) fields.duration.value = `${v.slice(0, -2).padStart(2, "0")}:${v.slice(-2)}`;
    });
  }

  // ======================= Bảng lịch sử =======================
  function renderFilter() {
    const used = [...new Set(logs.map((l) => l.sportId))];
    const options = [{ id: "all", name: "Tất cả" }, ...used.map((id) => ({ id: String(id), name: sportName(id) }))];
    $("sport-filter").innerHTML = options
      .map((o) => `<button class="chip" type="button" data-filter="${o.id}" aria-pressed="${o.id === filterSport}">${escapeHtml(o.name)}</button>`)
      .join("");
    $("sport-filter").querySelectorAll("[data-filter]").forEach((chip) =>
      chip.addEventListener("click", () => {
        filterSport = chip.dataset.filter;
        renderHistory();
      })
    );
  }

  function renderHistory() {
    renderFilter();
    const area = $("history-area");
    const rows = logs
      .filter((l) => filterSport === "all" || String(l.sportId) === filterSport)
      .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
    if (!rows.length) {
      SportCoachUI.renderState(area, "empty", logs.length ? "Không có buổi tập nào của môn này." : "Chưa có buổi tập nào. Hãy bấm giờ và ghi buổi đầu tiên!");
      return;
    }
    area.innerHTML = `
      <div class="table-wrap">
        <table class="log-table">
          <caption class="sr-only">Lịch sử ${rows.length} buổi tập</caption>
          <thead>
            <tr>
              <th scope="col">Ngày</th><th scope="col">Môn</th><th scope="col">Loại bài</th>
              <th scope="col" class="text-right">Quãng đường</th><th scope="col" class="text-right">Thời gian</th>
              <th scope="col" class="text-right">Tốc độ/km</th><th scope="col">Gắng sức</th><th scope="col">Trạng thái</th>
              <th scope="col"><span class="sr-only">Thao tác</span></th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (l) => `
              <tr>
                <td>${S.formatShortDate(l.date)}</td>
                <td>${escapeHtml(sportName(l.sportId))}</td>
                <td>${escapeHtml(l.type || "—")}</td>
                <td class="text-right">${S.formatNumber(l.distanceMeters)} m</td>
                <td class="text-right">${S.formatClock(l.durationSeconds)}</td>
                <td class="text-right">${S.formatPace(S.pacePerKm(l.distanceMeters, l.durationSeconds))}</td>
                <td>${l.effort ? `${l.effort}/10` : "—"}</td>
                <td>${l.status === "draft" ? '<span class="badge badge-warning">Nháp</span>' : '<span class="badge badge-success">Hoàn thành</span>'}</td>
                <td><button class="btn btn-sm" type="button" data-edit="${l.id}" aria-label="Sửa buổi tập ngày ${S.formatShortDate(l.date)}">Sửa</button></td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>`;
    area.querySelectorAll("[data-edit]").forEach((btn) => btn.addEventListener("click", () => startEdit(Number(btn.dataset.edit))));
  }

  // ======================= Tải dữ liệu =======================
  async function load() {
    try {
      const [allSports, allLogs] = await Promise.all([SportCoachAPI.list("sports"), SportCoachAPI.list("trainingLogs")]);
      sports = allSports;
      logs = allLogs.filter((l) => Number(l.studentId) === me.id);
      const usable = sports.filter((s) => s.status === "active");
      fields.sport.innerHTML = `<option value="">— Chọn môn —</option>${usable.map((s) => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join("")}`;
      resetForm();
      if (usable.length) fields.sport.value = usable[0].id;
      renderHistory();
    } catch (err) {
      SportCoachUI.renderState($("history-area"), "error", 'Không tải được nhật ký. <button class="btn btn-sm" type="button" id="retry">Thử lại</button>');
      $("retry").addEventListener("click", load);
    }
  }

  bindTimer();
  bindForm();
  load();
})();

/**
 * SportCoach — Xem thử video động tác (pages/visitor-clip-preview.html · SV1 · CRUD: R)
 *
 * 1. Lấy `moves` có isPublic = true và status = "active" (video công khai cho khách).
 * 2. Trình phát <video>: Phát/Dừng, chọn tốc độ 0.5x / 1x / 1.5x.
 *    Khách (chưa đăng nhập) chỉ xem thử PREVIEW_SECONDS giây đầu, sau đó hiện lời mời đăng nhập.
 * 3. Các bước kỹ thuật (keyPoints): khách thấy FREE_STEPS bước đầu, các bước còn lại bị khóa.
 * 4. File video không tồn tại / lỗi tải → báo lỗi ngay trên khung phát (không để màn hình đen).
 * 5. Hàng "Video công khai khác" để đổi video; mở trang với ?move=<id> thì chọn sẵn video đó.
 */
(function () {
  const PREVIEW_SECONDS = 15;
  const FREE_STEPS = 2;
  const SPEEDS = [0.5, 1, 1.5];

  const area = document.getElementById("clip-area");
  const relatedList = document.getElementById("related-list");
  const loggedIn = SportCoachUI.isLoggedIn ? SportCoachUI.isLoggedIn() : SportCoachUI.getSessionUser().role !== "visitor";

  let clips = [];
  let sports = [];
  let currentId = Number(new URLSearchParams(window.location.search).get("move")) || null;

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text == null ? "" : String(text);
    return div.innerHTML;
  }

  /** 45 → "0:45" */
  function formatDuration(sec) {
    const s = Math.max(0, Math.round(sec || 0));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }

  function sportName(id) {
    const sport = sports.find((s) => s.id === id);
    return sport ? sport.name : "Môn khác";
  }

  // ---------- Vẽ khu vực chính ----------
  function renderClip() {
    const clip = clips.find((c) => c.id === currentId);
    const steps = clip.keyPoints || [];

    area.innerHTML = `
      <div class="visitor-layout">
        <div class="player-col">
          <div class="player" id="player">
            <video id="video" preload="metadata" playsinline aria-label="Video động tác: ${escapeHtml(clip.title)}">
              <source src="${escapeHtml(clip.videoUrl)}" type="video/mp4" />
            </video>
            <div class="player-overlay" id="player-overlay" hidden></div>
          </div>
          <div class="player-controls" role="group" aria-label="Điều khiển video">
            <button class="btn btn-primary btn-sm" type="button" id="play-btn" aria-label="Phát video">▶ Phát</button>
            <span class="text-muted" id="time-label">0:00 / ${formatDuration(clip.durationSec)}</span>
            <span class="toolbar-spacer"></span>
            <div class="chip-group" role="group" aria-label="Tốc độ phát">
              ${SPEEDS.map((s) => `<button class="chip" type="button" data-speed="${s}" aria-pressed="${s === 1}">${s}x</button>`).join("")}
            </div>
          </div>
          <div class="clip-meta">
            <h2 class="card-title" style="margin: 0">${escapeHtml(clip.title)}</h2>
            <span class="badge badge-accent">${escapeHtml(sportName(clip.sportId))}</span>
            <span class="badge badge-success">${escapeHtml(clip.level)}</span>
            <span class="badge badge-neutral">${formatDuration(clip.durationSec)}</span>
          </div>
          ${loggedIn ? "" : `<p class="text-muted">Khách được xem thử ${PREVIEW_SECONDS} giây đầu của mỗi video.</p>`}
        </div>

        <aside class="card" aria-labelledby="steps-title">
          <h2 class="card-title" id="steps-title">Các bước kỹ thuật</h2>
          <ol class="steps-list">
            ${steps
              .map((step, i) => {
                const locked = !loggedIn && i >= FREE_STEPS;
                return `<li class="${locked ? "is-locked" : ""}" ${locked ? 'aria-hidden="true"' : ""}><b>${i + 1}</b><span>${escapeHtml(step)}</span></li>`;
              })
              .join("")}
          </ol>
          ${
            !loggedIn && steps.length > FREE_STEPS
              ? `<div class="lock-box">
                   <b>Đăng nhập để xem đầy đủ ${steps.length} bước và lỗi thường gặp</b>
                   <a class="btn btn-primary btn-sm" href="./login.html">Đăng nhập</a>
                 </div>`
              : clip.commonErrors
                ? `<div class="alert alert-warning"><b>Lỗi thường gặp:</b> ${escapeHtml(clip.commonErrors)}</div>`
                : ""
          }
        </aside>
      </div>`;

    bindPlayer(clip);
  }

  // ---------- Trình phát ----------
  function bindPlayer(clip) {
    const video = document.getElementById("video");
    const playBtn = document.getElementById("play-btn");
    const overlay = document.getElementById("player-overlay");
    const timeLabel = document.getElementById("time-label");
    const speedChips = [...area.querySelectorAll("[data-speed]")];

    function showOverlay(html) {
      overlay.innerHTML = html;
      overlay.hidden = false;
    }

    function setPlaying(isPlaying) {
      playBtn.textContent = isPlaying ? "❚❚ Dừng" : "▶ Phát";
      playBtn.setAttribute("aria-label", isPlaying ? "Dừng video" : "Phát video");
    }

    playBtn.addEventListener("click", () => {
      if (video.paused) {
        // Khách đã xem hết phần thử thì không cho phát tiếp
        if (!loggedIn && video.currentTime >= PREVIEW_SECONDS) return;
        video.play().catch(() => {}); // lỗi tải được xử lý ở sự kiện "error" bên dưới
      } else {
        video.pause();
      }
    });

    video.addEventListener("play", () => setPlaying(true));
    video.addEventListener("pause", () => setPlaying(false));

    video.addEventListener("timeupdate", () => {
      const total = video.duration || clip.durationSec;
      timeLabel.textContent = `${formatDuration(video.currentTime)} / ${formatDuration(total)}`;
      // Hết thời gian xem thử dành cho khách
      if (!loggedIn && video.currentTime >= PREVIEW_SECONDS) {
        video.pause();
        playBtn.disabled = true;
        showOverlay(`<b>Hết ${PREVIEW_SECONDS} giây xem thử</b><span>Đăng nhập để xem toàn bộ video và luyện tập.</span>
          <a class="btn btn-primary btn-sm" href="./login.html">Đăng nhập</a>`);
      }
    });

    speedChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        video.playbackRate = Number(chip.dataset.speed);
        speedChips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
      });
    });

    // File video không có / hỏng: lỗi nằm ở thẻ <source> nên phải nghe trên source
    const onVideoError = () => {
      playBtn.disabled = true;
      speedChips.forEach((c) => (c.disabled = true));
      showOverlay(`<b>Không tải được video</b><span>File video chưa được tải lên hoặc bị lỗi. Bạn vẫn có thể xem các bước kỹ thuật bên cạnh.</span>`);
      overlay.classList.add("is-error");
      overlay.setAttribute("role", "alert");
    };
    video.querySelector("source").addEventListener("error", onVideoError);
    video.addEventListener("error", onVideoError);
  }

  // ---------- Hàng video khác ----------
  function renderRelated() {
    const others = clips.filter((c) => c.id !== currentId);
    if (!others.length) {
      relatedList.innerHTML = '<div class="state-box empty" style="grid-column: 1 / -1">Chưa có video công khai nào khác.</div>';
      return;
    }
    relatedList.innerHTML = others
      .map(
        (c) => `
        <a class="card related-card" href="?move=${c.id}" data-move="${c.id}">
          <span class="related-thumb" aria-hidden="true">▶ ${formatDuration(c.durationSec)}</span>
          <b>${escapeHtml(c.title)}</b>
          <span class="text-muted">${escapeHtml(sportName(c.sportId))} · ${escapeHtml(c.level)}</span>
        </a>`
      )
      .join("");
  }

  // Đổi video không cần tải lại trang (vẫn cập nhật ?move= trên thanh địa chỉ)
  relatedList.addEventListener("click", (e) => {
    const link = e.target.closest("[data-move]");
    if (!link) return;
    e.preventDefault();
    currentId = Number(link.dataset.move);
    history.replaceState(null, "", `?move=${currentId}`);
    renderClip();
    renderRelated();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // ---------- Tải dữ liệu ----------
  async function load() {
    try {
      const [allMoves, allSports] = await Promise.all([SportCoachAPI.list("moves"), SportCoachAPI.list("sports")]);
      sports = allSports;
      clips = allMoves.filter((m) => m.isPublic && m.status === "active");

      if (!clips.length) {
        area.innerHTML = '<div class="state-box empty">Hiện chưa có video động tác công khai nào.</div>';
        relatedList.innerHTML = "";
        return;
      }
      if (!clips.some((c) => c.id === currentId)) currentId = clips[0].id;
      renderClip();
      renderRelated();
    } catch (error) {
      area.innerHTML = `
        <div class="state-box error" role="alert">
          Không tải được thư viện video.
          <button class="btn btn-sm" type="button" id="retry">Thử lại</button>
        </div>`;
      document.getElementById("retry").addEventListener("click", load);
      relatedList.innerHTML = "";
    }
  }

  load();
})();

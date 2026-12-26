/**
 * SportCoach — Cài đặt (pages/settings.html · SV3)
 *
 * 3 tab:
 * 1. Giao diện: chọn Sáng/Tối + cỡ chữ. Thay đổi được XEM TRƯỚC ngay, bấm "Lưu cài đặt" mới ghi vào localStorage.
 *    (js/main.js đọc lại 2 khóa này trên mọi trang: "sportcoach_theme", "sportcoach_font_size")
 * 2. Dữ liệu: khôi phục dữ liệu mẫu db.json (có hộp thoại xác nhận) → SportCoachAPI.resetLocalCache().
 * 3. Tài khoản: thông tin người đang đăng nhập + lối tắt Hồ sơ / Đăng xuất.
 */
(function () {
  const THEME_KEY = "sportcoach_theme";
  const FONT_KEY = "sportcoach_font_size";
  const MOCK_DB_KEY = "sportcoach_mock_db_v1"; // khóa js/api.js dùng để lưu dữ liệu tạm
  const DEFAULTS = { theme: "light", fontSize: 16 };

  // ---------- Tab ----------
  const tabs = [...document.querySelectorAll('[role="tab"]')];

  function selectTab(tab) {
    tabs.forEach((t) => {
      const selected = t === tab;
      t.setAttribute("aria-selected", String(selected));
      t.tabIndex = selected ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !selected;
    });
    tab.focus();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectTab(tab));
    // Phím mũi tên trái/phải để chuyển tab (chuẩn accessibility cho tablist)
    tab.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") selectTab(tabs[(index + 1) % tabs.length]);
      if (e.key === "ArrowLeft") selectTab(tabs[(index - 1 + tabs.length) % tabs.length]);
    });
  });

  // ---------- Tab 1: Giao diện ----------
  const themeInputs = [...document.querySelectorAll('input[name="theme"]')];
  const fontInput = document.getElementById("font-size");
  const fontValue = document.getElementById("font-size-value");

  function savedSettings() {
    return {
      theme: localStorage.getItem(THEME_KEY) || DEFAULTS.theme,
      fontSize: Number(localStorage.getItem(FONT_KEY)) || DEFAULTS.fontSize,
    };
  }

  /** Áp dụng (xem trước) lên trang hiện tại, chưa lưu */
  function preview({ theme, fontSize }) {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.style.fontSize = `${fontSize}px`;
    fontValue.textContent = `${fontSize} px`;
  }

  /** Đưa giá trị lên các ô điều khiển */
  function fillControls({ theme, fontSize }) {
    themeInputs.forEach((input) => (input.checked = input.value === theme));
    fontInput.value = String(fontSize);
    preview({ theme, fontSize });
  }

  function currentControls() {
    const checked = themeInputs.find((i) => i.checked);
    return { theme: checked ? checked.value : DEFAULTS.theme, fontSize: Number(fontInput.value) };
  }

  themeInputs.forEach((input) => input.addEventListener("change", () => preview(currentControls())));
  fontInput.addEventListener("input", () => preview(currentControls()));

  document.getElementById("save-display").addEventListener("click", () => {
    const { theme, fontSize } = currentControls();
    localStorage.setItem(THEME_KEY, theme);
    localStorage.setItem(FONT_KEY, String(fontSize));
    SportCoachUI.showToast("Đã lưu cài đặt giao diện.");
  });

  document.getElementById("reset-display").addEventListener("click", () => {
    fillControls(DEFAULTS);
    localStorage.setItem(THEME_KEY, DEFAULTS.theme);
    localStorage.removeItem(FONT_KEY);
    SportCoachUI.showToast("Đã khôi phục giao diện mặc định.");
  });

  // Rời trang mà chưa bấm Lưu thì trang sau vẫn dùng cài đặt cũ (main.js đọc từ localStorage)
  fillControls(savedSettings());

  // ---------- Tab 2: Dữ liệu ----------
  const dataStatus = document.getElementById("data-status");
  const modal = document.getElementById("reset-modal");
  const openBtn = document.getElementById("open-reset");

  function renderDataStatus() {
    const cached = localStorage.getItem(MOCK_DB_KEY);
    if (!cached) {
      SportCoachUI.renderState(dataStatus, "empty", "Chưa có dữ liệu tạm. Hệ thống đang dùng dữ liệu gốc từ db.json.");
      return;
    }
    const sizeKb = (cached.length / 1024).toFixed(1);
    dataStatus.innerHTML = `<div class="alert alert-info">Đang có dữ liệu tạm trên trình duyệt (khoảng ${sizeKb} KB).</div>`;
  }

  function openModal() {
    modal.hidden = false;
    document.getElementById("cancel-reset").focus();
  }

  function closeModal() {
    modal.hidden = true;
    openBtn.focus();
  }

  openBtn.addEventListener("click", openModal);
  document.getElementById("cancel-reset").addEventListener("click", closeModal);
  // Bấm ra ngoài hộp thoại hoặc nhấn Esc để đóng
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });
  modal.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });

  document.getElementById("confirm-reset").addEventListener("click", () => {
    SportCoachAPI.resetLocalCache();
    closeModal();
    renderDataStatus();
    SportCoachUI.showToast("Đã khôi phục dữ liệu mẫu từ db.json.");
  });

  renderDataStatus();

  // ---------- Tab 3: Tài khoản ----------
  const accountInfo = document.getElementById("account-info");
  if (SportCoachUI.isLoggedIn()) {
    const user = SportCoachUI.getSessionUser();
    const div = document.createElement("div");
    div.className = "settings-account";
    div.innerHTML = `
      <p><b></b><br /><span class="text-muted"></span></p>
      <div class="toolbar">
        <a class="btn" href="./profile.html">Xem hồ sơ</a>
        <button class="btn btn-danger" type="button" id="settings-logout">Đăng xuất</button>
      </div>`;
    // Gán chữ bằng textContent để không chèn HTML từ dữ liệu người dùng
    div.querySelector("b").textContent = user.name;
    div.querySelector("span").textContent = `${SportCoachUI.ROLE_LABELS[user.role] || ""} · ${user.email || ""}`;
    accountInfo.appendChild(div);
    document.getElementById("settings-logout").addEventListener("click", SportCoachUI.logout);
  } else {
    accountInfo.innerHTML = '<p class="text-muted">Bạn đang xem với tư cách Khách.</p><a class="btn btn-primary" href="./login.html">Đăng nhập</a>';
  }
})();

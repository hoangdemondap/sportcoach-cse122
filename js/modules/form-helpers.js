/**
 * SportCoach — Hàm dùng chung cho form (SV1)
 * Dùng ở: login, register, forgot-password.
 * Gắn vào window.SportCoachForm để các trang gọi.
 */
(function (global) {
  // Email hợp lệ: có phần tên, @, tên miền và đuôi (vd: minhanh.hs@sportcoach.edu.vn)
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function isValidEmail(value) {
    return EMAIL_PATTERN.test(String(value).trim());
  }

  /**
   * Hiện lỗi ngay dưới ô nhập.
   * Ô nhập cần có một <span class="form-error" id="<id ô>-error"> đi kèm.
   * Thêm aria-invalid để trình đọc màn hình biết ô này đang sai.
   */
  function setFieldError(input, message) {
    const errorEl = document.getElementById(`${input.id}-error`);
    input.classList.add("is-invalid");
    input.setAttribute("aria-invalid", "true");
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.hidden = false;
    }
  }

  function clearFieldError(input) {
    const errorEl = document.getElementById(`${input.id}-error`);
    input.classList.remove("is-invalid");
    input.removeAttribute("aria-invalid");
    if (errorEl) {
      errorEl.textContent = "";
      errorEl.hidden = true;
    }
  }

  /**
   * Kiểm tra cả form theo danh sách luật.
   * rules: [{ input, check: (value) => "thông báo lỗi" hoặc "" nếu hợp lệ }]
   * Trả về true nếu mọi ô đều hợp lệ; ô sai đầu tiên sẽ được focus.
   */
  function validate(rules) {
    let firstInvalid = null;
    rules.forEach(({ input, check }) => {
      const value = input.type === "checkbox" ? input.checked : input.value.trim();
      const message = check(value);
      if (message) {
        setFieldError(input, message);
        if (!firstInvalid) firstInvalid = input;
      } else {
        clearFieldError(input);
      }
    });
    if (firstInvalid) firstInvalid.focus();
    return !firstInvalid;
  }

  /**
   * Chấm độ mạnh mật khẩu từ 0 đến 4:
   * +1 nếu đủ 8 ký tự, +1 có chữ thường và chữ hoa, +1 có số, +1 có ký tự đặc biệt.
   */
  function passwordStrength(password) {
    let score = 0;
    if (password.length >= 8) score += 1;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
    if (/\d/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;
    const labels = ["Rất yếu", "Yếu", "Trung bình", "Mạnh", "Rất mạnh"];
    return { score, label: labels[score] };
  }

  /** Bật/tắt trạng thái đang xử lý của nút gửi (vòng xoay + disabled). */
  function setLoading(button, isLoading) {
    button.disabled = isLoading;
    button.classList.toggle("is-loading", isLoading);
  }

  /** Nút con mắt: đổi ô mật khẩu giữa ẩn và hiện. */
  function bindPasswordToggles(root) {
    (root || document).querySelectorAll("[data-toggle-password]").forEach((btn) => {
      const input = document.getElementById(btn.dataset.togglePassword);
      btn.addEventListener("click", () => {
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        btn.setAttribute("aria-pressed", String(show));
        btn.setAttribute("aria-label", show ? "Ẩn mật khẩu" : "Hiện mật khẩu");
        btn.textContent = show ? "Ẩn" : "Hiện";
      });
    });
  }

  /** Đường dẫn bảng điều khiển theo vai trò (trang đang ở thư mục pages/). */
  function dashboardFor(role) {
    const map = { student: "student-dashboard.html", teacher: "teacher-dashboard.html", admin: "admin-dashboard.html" };
    return map[role] || "visitor-sport-overview.html";
  }

  global.SportCoachForm = {
    isValidEmail,
    setFieldError,
    clearFieldError,
    validate,
    passwordStrength,
    setLoading,
    bindPasswordToggles,
    dashboardFor,
  };
})(window);

/**
 * SportCoach — Đăng nhập (pages/login.html · SV1)
 *
 * Luồng xử lý:
 * 1. Kiểm tra hợp lệ: email đúng định dạng, mật khẩu ít nhất 6 ký tự.
 * 2. Tìm email trong bảng `users` qua SportCoachAPI (JSON Server hoặc db.json/localStorage).
 * 3. Kiểm tra trạng thái tài khoản: active → cho vào; pending → chờ duyệt; rejected → bị từ chối; archived → bị khóa.
 * 4. Lưu người dùng vào phiên (SportCoachUI.setSessionUser) rồi chuyển tới bảng điều khiển đúng vai trò.
 *
 * Ghi chú: db.json không lưu mật khẩu (Mock API), nên chỉ kiểm tra độ dài mật khẩu, không so khớp.
 */
(function () {
  const REMEMBER_KEY = "sportcoach_remember_email";
  const { isValidEmail, validate, setLoading, bindPasswordToggles, dashboardFor } = window.SportCoachForm;

  const form = document.getElementById("login-form");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const rememberInput = document.getElementById("remember");
  const submitBtn = document.getElementById("login-submit");
  const statusBox = document.getElementById("login-status");

  bindPasswordToggles(form);

  // Nếu lần trước chọn "Ghi nhớ đăng nhập" thì điền sẵn email
  const remembered = localStorage.getItem(REMEMBER_KEY);
  if (remembered) {
    emailInput.value = remembered;
    rememberInput.checked = true;
  }

  function showStatus(type, message) {
    // type: "error" | "warning" → dùng hộp .alert trong style.css
    const cls = type === "warning" ? "alert alert-warning" : "alert alert-danger";
    statusBox.innerHTML = `<div class="${cls}" role="alert">${message}</div>`;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    statusBox.innerHTML = "";

    // Bước 1: kiểm tra hợp lệ từng ô
    const ok = validate([
      {
        input: emailInput,
        check: (v) => (!v ? "Vui lòng nhập email." : !isValidEmail(v) ? "Email không hợp lệ." : ""),
      },
      {
        input: passwordInput,
        check: (v) => (!v ? "Vui lòng nhập mật khẩu." : v.length < 6 ? "Mật khẩu cần ít nhất 6 ký tự." : ""),
      },
    ]);
    if (!ok) return;

    // Bước 2: tìm tài khoản theo email
    setLoading(submitBtn, true);
    try {
      const email = emailInput.value.trim().toLowerCase();
      const users = await SportCoachAPI.list("users");
      const user = users.find((u) => String(u.email).toLowerCase() === email);

      // Bước 3: kiểm tra trạng thái tài khoản
      if (!user) {
        showStatus("error", "Email chưa được đăng ký. Hãy kiểm tra lại hoặc <a href=\"./register.html\">tạo tài khoản mới</a>.");
        return;
      }
      if (user.status === "pending") {
        showStatus("warning", "Tài khoản đang chờ quản trị viên duyệt. Vui lòng quay lại sau.");
        return;
      }
      if (user.status === "rejected") {
        showStatus("error", "Tài khoản đã bị từ chối. Liên hệ quản trị viên nếu bạn nghĩ đây là nhầm lẫn.");
        return;
      }
      if (user.status === "archived") {
        showStatus("error", "Tài khoản đã bị lưu trữ. Liên hệ quản trị viên để được mở lại.");
        return;
      }

      // Bước 4: lưu phiên và chuyển trang theo vai trò
      if (rememberInput.checked) localStorage.setItem(REMEMBER_KEY, user.email);
      else localStorage.removeItem(REMEMBER_KEY);

      SportCoachUI.setSessionUser({ id: user.id, name: user.name, email: user.email, role: user.role, grade: user.grade });
      SportCoachUI.showToast(`Xin chào ${user.name}!`);
      window.location.href = `./${dashboardFor(user.role)}`;
    } catch (error) {
      showStatus("error", "Không tải được dữ liệu người dùng. Vui lòng thử lại.");
    } finally {
      setLoading(submitBtn, false);
    }
  }

  form.addEventListener("submit", handleSubmit);

  // Nút tài khoản demo: điền sẵn email + mật khẩu mẫu rồi đăng nhập
  document.querySelectorAll("[data-demo-email]").forEach((btn) => {
    btn.addEventListener("click", () => {
      emailInput.value = btn.dataset.demoEmail;
      passwordInput.value = "demo123";
      form.requestSubmit();
    });
  });
})();

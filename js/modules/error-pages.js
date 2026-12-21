/**
 * SportCoach — Trang lỗi 403 / 404 (pages/403.html, pages/404.html · SV3)
 *
 * 404: nút "Quay lại trang trước" (nếu có lịch sử, ngược lại về trang chủ).
 * 403: nút "Về bảng điều khiển" trỏ tới dashboard đúng vai trò của người đang đăng nhập;
 *      chưa đăng nhập thì nút thành "Đăng nhập".
 */
(function () {
  // ---- 404 ----
  const backBtn = document.getElementById("go-back");
  if (backBtn) {
    backBtn.addEventListener("click", () => {
      if (window.history.length > 1) window.history.back();
      else window.location.href = "../index.html";
    });
  }

  // ---- 403 ----
  const dashboardBtn = document.getElementById("go-dashboard");
  if (dashboardBtn) {
    const message = document.getElementById("forbidden-message");
    const switchBtn = document.getElementById("switch-account");

    if (SportCoachUI.isLoggedIn()) {
      const user = SportCoachUI.getSessionUser();
      const roleLabel = SportCoachUI.ROLE_LABELS[user.role] || user.role;
      dashboardBtn.href = SportCoachUI.dashboardUrl(user.role);
      dashboardBtn.textContent = `Về bảng điều khiển ${roleLabel}`;
      message.textContent = `Bạn đang đăng nhập với vai trò ${roleLabel}. Trang này dành cho vai trò khác — nếu cần quyền truy cập, hãy liên hệ quản trị viên.`;
      // "Đăng nhập tài khoản khác": đăng xuất trước rồi mới tới trang đăng nhập
      switchBtn.addEventListener("click", (e) => {
        e.preventDefault();
        localStorage.removeItem("sportcoach_current_user");
        window.location.href = "./login.html";
      });
    } else {
      dashboardBtn.href = "./login.html";
      dashboardBtn.textContent = "Đăng nhập";
      switchBtn.hidden = true;
      message.textContent = "Bạn cần đăng nhập đúng vai trò để mở trang này.";
    }
  }
})();

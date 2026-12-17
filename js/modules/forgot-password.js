/**
 * SportCoach — Quên mật khẩu (pages/forgot-password.html · SV1)
 *
 * 3 bước:
 * 1. Nhập email → kiểm tra email có trong `users` → tạo mã OTP 6 số (mô phỏng gửi email).
 * 2. Nhập OTP vào 6 ô (tự nhảy ô, dán cả mã) → so khớp; nút "Gửi lại" đếm ngược 30 giây.
 * 3. Đặt mật khẩu mới (≥ 8 ký tự, có chữ và số, nhập lại khớp) → hiện thông báo thành công.
 *
 * Ghi chú: không có máy chủ email thật, nên mã OTP được hiện bằng toast để kiểm thử.
 */
(function () {
  const { isValidEmail, validate, setFieldError, clearFieldError, setLoading } = window.SportCoachForm;
  const RESEND_SECONDS = 30;

  const steps = document.querySelectorAll("#fp-steps li");
  const statusBox = document.getElementById("fp-status");
  const emailForm = document.getElementById("step-email");
  const otpForm = document.getElementById("step-otp");
  const resetForm = document.getElementById("step-reset");
  const doneBox = document.getElementById("step-done");
  const emailInput = document.getElementById("fp-email");
  const otpGroup = document.getElementById("fp-otp");
  const otpInputs = [...otpGroup.querySelectorAll("input")];
  const otpError = document.getElementById("fp-otp-error");
  const resendBtn = document.getElementById("fp-resend");

  let currentOtp = "";
  let countdownTimer = null;

  /** Chuyển sang bước số `n` (1, 2, 3; 4 = hoàn tất) và cập nhật thanh bước. */
  function goToStep(n) {
    [emailForm, otpForm, resetForm, doneBox].forEach((el, i) => (el.hidden = i !== n - 1));
    steps.forEach((li, i) => {
      li.classList.toggle("done", i < n - 1);
      li.classList.toggle("current", i === n - 1);
    });
    statusBox.innerHTML = "";
  }

  /** Che bớt email: minhanh.hs@... → m•••@sportcoach.edu.vn */
  function maskEmail(email) {
    const [name, domain] = email.split("@");
    return `${name[0]}•••@${domain}`;
  }

  /** Tạo mã 6 số ngẫu nhiên và "gửi" (hiện toast để kiểm thử). */
  function sendOtp() {
    currentOtp = String(Math.floor(100000 + Math.random() * 900000));
    SportCoachUI.showToast(`Mã OTP (mô phỏng email): ${currentOtp}`);
    statusBox.innerHTML = `<div class="alert alert-info">Chế độ thử nghiệm: mã xác thực là <b>${currentOtp}</b></div>`;
    startCountdown();
  }

  /** Đếm ngược 30 giây rồi mới cho bấm "Gửi lại mã". */
  function startCountdown() {
    let left = RESEND_SECONDS;
    resendBtn.disabled = true;
    resendBtn.textContent = `Gửi lại mã sau ${left} giây`;
    clearInterval(countdownTimer);
    countdownTimer = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearInterval(countdownTimer);
        resendBtn.disabled = false;
        resendBtn.textContent = "Gửi lại mã";
      } else {
        resendBtn.textContent = `Gửi lại mã sau ${left} giây`;
      }
    }, 1000);
  }

  // ---------- Bước 1: email ----------
  emailForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const ok = validate([
      { input: emailInput, check: (v) => (!v ? "Vui lòng nhập email." : !isValidEmail(v) ? "Email không hợp lệ." : "") },
    ]);
    if (!ok) return;

    const btn = document.getElementById("fp-send");
    setLoading(btn, true);
    try {
      const email = emailInput.value.trim().toLowerCase();
      const users = await SportCoachAPI.list("users");
      const user = users.find((u) => String(u.email).toLowerCase() === email);
      if (!user) {
        setFieldError(emailInput, "Không tìm thấy tài khoản với email này.");
        emailInput.focus();
        return;
      }
      document.getElementById("fp-email-masked").textContent = maskEmail(user.email);
      goToStep(2);
      sendOtp();
      otpInputs[0].focus();
    } catch (error) {
      statusBox.innerHTML = '<div class="alert alert-danger" role="alert">Không tải được dữ liệu. Vui lòng thử lại.</div>';
    } finally {
      setLoading(btn, false);
    }
  });

  // ---------- Bước 2: OTP ----------
  /** Rải các chữ số vào các ô bắt đầu từ ô `start`, rồi focus ô kế tiếp còn trống. */
  function fillFrom(start, digits) {
    let i = start;
    for (const d of digits) {
      if (i >= otpInputs.length) break;
      otpInputs[i].value = d;
      i += 1;
    }
    otpInputs[Math.min(i, otpInputs.length - 1)].focus();
  }

  otpInputs.forEach((input, index) => {
    // Mỗi ô giữ 1 chữ số; nếu gõ nhanh/tự điền nhiều số cùng lúc thì rải sang các ô sau
    input.addEventListener("input", () => {
      const digits = input.value.replace(/\D/g, "");
      if (digits.length > 1) {
        fillFrom(index, digits);
      } else {
        input.value = digits;
        if (digits && index < otpInputs.length - 1) otpInputs[index + 1].focus();
      }
    });
    // Backspace ở ô trống thì lùi về ô trước
    input.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !input.value && index > 0) otpInputs[index - 1].focus();
    });
    // Dán cả mã 6 số vào bất kỳ ô nào
    input.addEventListener("paste", (e) => {
      const digits = (e.clipboardData.getData("text") || "").replace(/\D/g, "").slice(0, 6);
      if (!digits) return;
      e.preventDefault();
      otpInputs.forEach((box) => (box.value = ""));
      fillFrom(0, digits);
    });
  });

  function showOtpError(message) {
    otpGroup.classList.add("is-invalid");
    otpError.textContent = message;
    otpError.hidden = false;
  }

  otpForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const code = otpInputs.map((i) => i.value).join("");
    if (code.length < 6) return showOtpError("Vui lòng nhập đủ 6 số.");
    if (code !== currentOtp) return showOtpError("Mã xác thực không đúng.");
    otpGroup.classList.remove("is-invalid");
    otpError.hidden = true;
    clearInterval(countdownTimer);
    goToStep(3);
    document.getElementById("fp-password").focus();
  });

  resendBtn.addEventListener("click", () => {
    otpInputs.forEach((i) => (i.value = ""));
    otpInputs[0].focus();
    sendOtp();
  });

  // ---------- Bước 3: mật khẩu mới ----------
  resetForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const passwordInput = document.getElementById("fp-password");
    const confirmInput = document.getElementById("fp-confirm");
    const ok = validate([
      {
        input: passwordInput,
        check: (v) => (!v ? "Vui lòng nhập mật khẩu mới." : v.length < 8 || !/[A-Za-z]/.test(v) || !/\d/.test(v) ? "Mật khẩu cần ít nhất 8 ký tự, gồm cả chữ và số." : ""),
      },
      { input: confirmInput, check: (v) => (v !== passwordInput.value ? "Mật khẩu nhập lại không khớp." : "") },
    ]);
    if (!ok) return;
    // Mock API không lưu mật khẩu → chỉ mô phỏng thành công
    clearFieldError(passwordInput);
    goToStep(4);
    doneBox.querySelector("a").focus();
  });
})();

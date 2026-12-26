/**
 * SportCoach — Đăng ký tài khoản (pages/register.html · SV1)
 *
 * Luồng xử lý:
 * 1. Kiểm tra hợp lệ: họ tên, email, ngày sinh, lớp (nếu là học sinh), mật khẩu, xác nhận, điều khoản.
 * 2. Kiểm tra email chưa có trong bảng `users`.
 * 3. Tạo người dùng mới với status "pending" (chờ quản trị viên duyệt) qua SportCoachAPI.create.
 * 4. Ẩn form, hiện thông báo thành công.
 */
(function () {
  const { isValidEmail, validate, passwordStrength, setLoading, bindPasswordToggles } = window.SportCoachForm;

  const form = document.getElementById("register-form");
  const nameInput = document.getElementById("reg-name");
  const emailInput = document.getElementById("reg-email");
  const dobInput = document.getElementById("reg-dob");
  const gradeGroup = document.getElementById("grade-group");
  const gradeInput = document.getElementById("reg-grade");
  const passwordInput = document.getElementById("reg-password");
  const confirmInput = document.getElementById("reg-confirm");
  const termsInput = document.getElementById("reg-terms");
  const submitBtn = document.getElementById("reg-submit");
  const strengthBar = document.getElementById("reg-strength");
  const strengthLabel = document.getElementById("reg-strength-label");
  const statusBox = document.getElementById("reg-status");
  const successBox = document.getElementById("reg-success");

  bindPasswordToggles(form);

  function selectedRole() {
    return form.querySelector('input[name="reg-role"]:checked').value;
  }

  // Giáo viên không cần chọn lớp → ẩn ô Lớp
  form.querySelectorAll('input[name="reg-role"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      gradeGroup.hidden = selectedRole() !== "student";
    });
  });

  // Cập nhật thanh độ mạnh mật khẩu mỗi lần gõ
  passwordInput.addEventListener("input", () => {
    const { score, label } = passwordStrength(passwordInput.value);
    strengthBar.dataset.score = passwordInput.value ? String(score) : "0";
    strengthLabel.textContent = passwordInput.value ? `Độ mạnh: ${label}` : "";
  });

  // Tính tuổi từ ngày sinh (yyyy-mm-dd)
  function ageFrom(dateString) {
    const dob = new Date(dateString);
    const now = new Date();
    let age = now.getFullYear() - dob.getFullYear();
    const beforeBirthday = now.getMonth() < dob.getMonth() || (now.getMonth() === dob.getMonth() && now.getDate() < dob.getDate());
    if (beforeBirthday) age -= 1;
    return age;
  }

  function buildRules() {
    const role = selectedRole();
    const rules = [
      {
        input: nameInput,
        check: (v) => (!v ? "Vui lòng nhập họ và tên." : v.split(/\s+/).length < 2 ? "Nhập đầy đủ họ và tên (ít nhất 2 từ)." : ""),
      },
      {
        input: emailInput,
        check: (v) => (!v ? "Vui lòng nhập email." : !isValidEmail(v) ? "Email không hợp lệ." : ""),
      },
      {
        input: dobInput,
        check: (v) => {
          if (!v) return "Vui lòng chọn ngày sinh.";
          const age = ageFrom(v);
          if (Number.isNaN(age) || age < 0) return "Ngày sinh không hợp lệ.";
          if (role === "student" && (age < 14 || age > 20)) return "Học sinh THPT cần từ 14 đến 20 tuổi.";
          if (role === "teacher" && age < 22) return "Giáo viên cần từ 22 tuổi trở lên.";
          return "";
        },
      },
      {
        input: passwordInput,
        check: (v) => (!v ? "Vui lòng nhập mật khẩu." : v.length < 8 || !/[A-Za-z]/.test(v) || !/\d/.test(v) ? "Mật khẩu cần ít nhất 8 ký tự, gồm cả chữ và số." : ""),
      },
      {
        input: confirmInput,
        check: (v) => (!v ? "Vui lòng nhập lại mật khẩu." : v !== passwordInput.value ? "Mật khẩu xác nhận không khớp." : ""),
      },
      { input: termsInput, check: (checked) => (checked ? "" : "Bạn cần đồng ý điều khoản để tiếp tục.") },
    ];
    // Chỉ học sinh mới bắt buộc chọn lớp
    if (role === "student") {
      rules.splice(3, 0, { input: gradeInput, check: (v) => (v ? "" : "Vui lòng chọn lớp.") });
    }
    return rules;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    statusBox.innerHTML = "";
    if (!validate(buildRules())) return;

    setLoading(submitBtn, true);
    try {
      const email = emailInput.value.trim().toLowerCase();
      const users = await SportCoachAPI.list("users");
      if (users.some((u) => String(u.email).toLowerCase() === email)) {
        window.SportCoachForm.setFieldError(emailInput, "Email này đã được đăng ký.");
        emailInput.focus();
        return;
      }

      const role = selectedRole();
      await SportCoachAPI.create("users", {
        name: nameInput.value.trim(),
        email,
        role,
        grade: role === "student" ? gradeInput.value : "Khối 10-12",
        status: "pending", // chờ quản trị viên duyệt trong admin-user-management
        createdAt: new Date().toISOString(),
      });

      form.hidden = true;
      successBox.hidden = false;
      successBox.querySelector("a").focus();
    } catch (error) {
      statusBox.innerHTML = '<div class="alert alert-danger" role="alert">Không lưu được tài khoản. Vui lòng thử lại.</div>';
    } finally {
      setLoading(submitBtn, false);
    }
  }

  form.addEventListener("submit", handleSubmit);
})();

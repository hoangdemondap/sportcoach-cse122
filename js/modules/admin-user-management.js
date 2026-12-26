/**
 * SportCoach — Quản lý người dùng (pages/admin-user-management.html · SV3 · CRUD: C/R/U/D)
 *
 * C: "+ Thêm tài khoản" → hộp thoại có kiểm tra (họ tên, email đúng dạng và chưa trùng, lớp dạng 10A1).
 * R: bảng người dùng, tìm theo tên/email, lọc vai trò/khối/trạng thái, phân trang 8 dòng; tab "Khối lớp".
 * U: Sửa, Duyệt / Từ chối tài khoản chờ (do register.html tạo), Lưu trữ / Khôi phục, thao tác hàng loạt.
 * D: Xoá vĩnh viễn — chỉ cho tài khoản đã Lưu trữ hoặc Bị từ chối, luôn hỏi xác nhận.
 * Không cho quản trị viên tự lưu trữ / xoá chính mình.
 * Mở với ?status=pending để lọc sẵn tài khoản chờ duyệt (link từ trang Tổng quan).
 */
(function () {
  const A = window.SportCoachAdmin;
  const F = window.SportCoachForm;
  const { escapeHtml } = A;
  const PAGE_SIZE = 8;
  const GRADE_PATTERN = /^(10|11|12)A\d{1,2}$/;
  const $ = (id) => document.getElementById(id);

  const me = SportCoachUI.getSessionUser();
  let users = [];
  let page = 1;
  let editingId = null;
  const selected = new Set();
  const filters = { search: "", role: "", grade: "", status: new URLSearchParams(location.search).get("status") || "" };

  const modal = $("user-modal");
  const form = $("user-form");
  const fields = { name: $("u-name"), email: $("u-email"), role: $("u-role"), grade: $("u-grade"), status: $("u-status") };

  function gradeLevel(grade) {
    const m = String(grade || "").match(/^(10|11|12)/);
    return m ? m[1] : "";
  }

  function isMe(user) {
    return Number(user.id) === Number(me.id);
  }

  // ======================= Bảng người dùng =======================
  function filtered() {
    const q = filters.search.trim().toLowerCase();
    return users
      .filter((u) => !q || `${u.name} ${u.email}`.toLowerCase().includes(q))
      .filter((u) => !filters.role || u.role === filters.role)
      .filter((u) => !filters.grade || (u.role === "student" && gradeLevel(u.grade) === filters.grade))
      .filter((u) => !filters.status || u.status === filters.status)
      .sort((a, b) => (a.status === "pending" ? -1 : 0) - (b.status === "pending" ? -1 : 0) || new Date(b.createdAt) - new Date(a.createdAt));
  }

  function actionButtons(u) {
    const name = escapeHtml(u.name);
    const btn = (action, label, cls) => `<button class="btn btn-sm ${cls || ""}" type="button" data-action="${action}" data-id="${u.id}" aria-label="${label} ${name}">${label}</button>`;
    const list = [btn("edit", "Sửa")];
    if (u.status === "pending") list.push(btn("approve", "Duyệt", "btn-primary"), btn("reject", "Từ chối"));
    if (u.status === "active" && !isMe(u)) list.push(btn("archive", "Lưu trữ"));
    if (u.status === "archived" || u.status === "rejected") list.push(btn("restore", "Khôi phục"), btn("delete", "Xoá", "btn-danger"));
    return list.join("");
  }

  function renderTable() {
    const area = $("user-table");
    const rows = filtered();
    const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
    page = Math.min(page, pages);
    const shown = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    if (!rows.length) {
      SportCoachUI.renderState(area, "empty", users.length ? "Không có tài khoản nào khớp bộ lọc." : "Chưa có tài khoản nào.");
      $("pager-row").innerHTML = "";
      return;
    }

    const allChecked = shown.every((u) => selected.has(u.id) || isMe(u));
    area.innerHTML = `
      <div class="table-wrap user-table-wrap">
        <table class="user-table">
          <caption class="sr-only">Danh sách ${rows.length} tài khoản</caption>
          <thead>
            <tr>
              <th scope="col"><input type="checkbox" id="check-all" ${allChecked ? "checked" : ""} aria-label="Chọn tất cả trên trang này" /></th>
              <th scope="col">Họ tên / Email</th>
              <th scope="col">Vai trò</th>
              <th scope="col">Lớp</th>
              <th scope="col">Trạng thái</th>
              <th scope="col">Ngày tạo</th>
              <th scope="col"><span class="sr-only">Thao tác</span></th>
            </tr>
          </thead>
          <tbody>
            ${shown
              .map(
                (u) => `
              <tr class="${selected.has(u.id) ? "is-selected" : ""}">
                <td>${isMe(u) ? "" : `<input type="checkbox" data-check="${u.id}" ${selected.has(u.id) ? "checked" : ""} aria-label="Chọn ${escapeHtml(u.name)}" />`}</td>
                <td><span class="user-cell">${A.avatar(u.name)}<span class="user-name"><b>${escapeHtml(u.name)}${isMe(u) ? ' <span class="badge badge-info">Bạn</span>' : ""}</b><small>${escapeHtml(u.email)}</small></span></span></td>
                <td>${escapeHtml(A.ROLE_NAMES[u.role] || u.role)}</td>
                <td>${u.role === "student" ? escapeHtml(u.grade || "—") : "—"}</td>
                <td>${A.statusBadge(u.status)}</td>
                <td>${A.formatDate(u.createdAt)}</td>
                <td><div class="row-actions">${actionButtons(u)}</div></td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>`;

    $("pager-row").innerHTML = `
      <span class="text-muted">${selected.size ? `Đã chọn ${selected.size} · ` : ""}Hiển thị ${(page - 1) * PAGE_SIZE + 1}–${(page - 1) * PAGE_SIZE + shown.length} / ${rows.length}</span>
      <nav class="pager" aria-label="Phân trang">
        <button class="btn btn-sm" type="button" data-page="${page - 1}" ${page === 1 ? "disabled" : ""} aria-label="Trang trước">‹</button>
        ${Array.from({ length: pages }, (_, i) => i + 1)
          .map((p) => `<button class="btn btn-sm ${p === page ? "btn-primary" : ""}" type="button" data-page="${p}" ${p === page ? 'aria-current="page"' : ""}>${p}</button>`)
          .join("")}
        <button class="btn btn-sm" type="button" data-page="${page + 1}" ${page === pages ? "disabled" : ""} aria-label="Trang sau">›</button>
      </nav>`;

    area.querySelectorAll("[data-action]").forEach((b) => b.addEventListener("click", () => handleAction(b.dataset.action, Number(b.dataset.id))));
    area.querySelectorAll("[data-check]").forEach((c) =>
      c.addEventListener("change", () => {
        const id = Number(c.dataset.check);
        if (c.checked) selected.add(id);
        else selected.delete(id);
        renderTable();
        renderBulk();
      })
    );
    $("check-all").addEventListener("change", (e) => {
      shown.filter((u) => !isMe(u)).forEach((u) => (e.target.checked ? selected.add(u.id) : selected.delete(u.id)));
      renderTable();
      renderBulk();
    });
    $("pager-row").querySelectorAll("[data-page]").forEach((b) =>
      b.addEventListener("click", () => {
        page = Number(b.dataset.page);
        renderTable();
      })
    );
  }

  function renderBulk() {
    $("bulk-bar").hidden = selected.size === 0;
    $("bulk-count").textContent = `Đã chọn ${selected.size} tài khoản`;
    const chosen = users.filter((u) => selected.has(u.id));
    $("bulk-approve").disabled = !chosen.some((u) => u.status === "pending");
    $("bulk-archive").disabled = !chosen.some((u) => u.status !== "archived");
  }

  // ======================= Tab Khối lớp =======================
  function renderClasses() {
    const grid = $("class-grid");
    const students = users.filter((u) => u.role === "student" && u.status !== "rejected");
    const classes = [...new Set(students.map((u) => u.grade).filter(Boolean))].sort((a, b) => a.localeCompare(b, "vi", { numeric: true }));
    const teachers = users.filter((u) => u.role === "teacher" && u.status === "active");
    if (!classes.length) {
      SportCoachUI.renderState(grid, "empty", "Chưa có học sinh nào được gán lớp.");
      return;
    }
    grid.innerHTML =
      classes
        .map((cls) => {
          const list = students.filter((u) => u.grade === cls);
          const count = (s) => list.filter((u) => u.status === s).length;
          return `
          <article class="card class-card">
            <div class="row-between"><h3 class="card-title">Lớp ${escapeHtml(cls)}</h3><span class="badge badge-success">Khối ${gradeLevel(cls)}</span></div>
            <p class="class-numbers"><b>${count("active")}</b> đang học · ${count("pending")} chờ duyệt · ${count("archived")} lưu trữ</p>
            <ul class="class-members">${list.map((u) => `<li>${escapeHtml(u.name)} ${u.status !== "active" ? A.statusBadge(u.status) : ""}</li>`).join("")}</ul>
            <button class="btn btn-sm" type="button" data-show-class="${escapeHtml(cls)}">Xem trong bảng</button>
          </article>`;
        })
        .join("") +
      `<article class="card class-card">
         <div class="row-between"><h3 class="card-title">Giáo viên</h3><span class="badge badge-info">${teachers.length} người</span></div>
         <ul class="class-members">${teachers.map((t) => `<li>${escapeHtml(t.name)} <span class="text-muted">· ${escapeHtml(t.grade || "—")}</span></li>`).join("") || "<li>Chưa có giáo viên.</li>"}</ul>
       </article>`;
    grid.querySelectorAll("[data-show-class]").forEach((b) =>
      b.addEventListener("click", () => {
        showTab("users");
        $("f-search").value = "";
        filters.search = "";
        filters.role = "student";
        $("f-role").value = "student";
        filters.grade = gradeLevel(b.dataset.showClass);
        $("f-grade").value = filters.grade;
        page = 1;
        renderTable();
      })
    );
  }

  function showTab(name) {
    const isUsers = name === "users";
    $("tab-users").setAttribute("aria-selected", String(isUsers));
    $("tab-classes").setAttribute("aria-selected", String(!isUsers));
    $("panel-users").hidden = !isUsers;
    $("panel-classes").hidden = isUsers;
    if (!isUsers) renderClasses();
  }

  // ======================= Thao tác trên 1 tài khoản =======================
  async function setStatus(user, status, message) {
    const updated = await SportCoachAPI.update("users", user.id, { status });
    Object.assign(user, updated || { status });
    SportCoachUI.showToast(message);
  }

  async function handleAction(action, id) {
    const user = users.find((u) => u.id === id);
    if (!user) return;
    const name = `<b>${escapeHtml(user.name)}${user.role === "student" && user.grade ? ` (${escapeHtml(user.grade)})` : ""}</b>`;
    try {
      if (action === "edit") return openForm(user);
      if (action === "approve") await setStatus(user, "active", `Đã duyệt tài khoản ${user.name}`);
      if (action === "restore") await setStatus(user, "active", `Đã khôi phục tài khoản ${user.name}`);
      if (action === "reject") {
        const ok = await A.confirmDialog({ title: "Từ chối tài khoản này?", html: `Tài khoản ${name} sẽ không đăng nhập được.`, confirmText: "Từ chối", tone: "danger" });
        if (!ok) return;
        await setStatus(user, "rejected", `Đã từ chối tài khoản ${user.name}`);
      }
      if (action === "archive") {
        const ok = await A.confirmDialog({
          title: "Lưu trữ tài khoản này?",
          html: `Tài khoản ${name} sẽ không đăng nhập được nữa. Dữ liệu luyện tập vẫn được giữ lại và có thể khôi phục.`,
          confirmText: "Lưu trữ",
          tone: "accent",
        });
        if (!ok) return;
        await setStatus(user, "archived", `Đã lưu trữ tài khoản ${user.name}`);
      }
      if (action === "delete") {
        const ok = await A.confirmDialog({
          title: "Xoá vĩnh viễn tài khoản?",
          html: `Tài khoản ${name} sẽ bị xoá khỏi hệ thống. <b>Không thể hoàn tác.</b>`,
          confirmText: "Xoá vĩnh viễn",
          tone: "danger",
        });
        if (!ok) return;
        await SportCoachAPI.remove("users", id);
        users = users.filter((u) => u.id !== id);
        selected.delete(id);
        SportCoachUI.showToast(`Đã xoá tài khoản ${user.name}`);
      }
      renderTable();
      renderBulk();
    } catch (err) {
      SportCoachUI.showToast("Thao tác không thành công. Vui lòng thử lại.");
    }
  }

  async function bulk(status) {
    const targets = users.filter((u) => selected.has(u.id) && !isMe(u) && (status === "active" ? u.status === "pending" : u.status !== "archived"));
    if (!targets.length) return;
    const ok = await A.confirmDialog({
      title: status === "active" ? `Duyệt ${targets.length} tài khoản?` : `Lưu trữ ${targets.length} tài khoản?`,
      html: targets.map((u) => escapeHtml(u.name)).join(", "),
      confirmText: status === "active" ? "Duyệt" : "Lưu trữ",
      tone: status === "active" ? "primary" : "accent",
    });
    if (!ok) return;
    try {
      for (const u of targets) {
        await SportCoachAPI.update("users", u.id, { status });
        u.status = status;
      }
      selected.clear();
      SportCoachUI.showToast(`Đã cập nhật ${targets.length} tài khoản`);
    } catch (err) {
      SportCoachUI.showToast("Có tài khoản chưa cập nhật được. Vui lòng thử lại.");
    }
    renderTable();
    renderBulk();
  }

  // ======================= Hộp thoại thêm / sửa =======================
  function syncGradeField() {
    const isStudent = fields.role.value === "student";
    $("u-grade-label").textContent = isStudent ? "Lớp" : "Khối phụ trách";
    fields.grade.placeholder = isStudent ? "VD: 10A1" : "VD: Khối 10-12";
    $("u-grade-hint").textContent = isStudent ? 'Học sinh: khối 10–12 + "A" + số lớp, VD 11A2.' : "Không bắt buộc với giáo viên / quản trị viên.";
  }

  function openForm(user) {
    editingId = user ? user.id : null;
    form.reset();
    Object.values(fields).forEach((input) => F.clearFieldError(input));
    $("user-modal-title").textContent = user ? `Sửa tài khoản: ${user.name}` : "Thêm tài khoản";
    $("user-save").textContent = user ? "Lưu thay đổi" : "Tạo tài khoản";
    if (user) {
      fields.name.value = user.name;
      fields.email.value = user.email;
      fields.role.value = user.role;
      fields.grade.value = user.grade || "";
      fields.status.value = user.status;
    }
    // Không cho tự đổi vai trò / trạng thái của chính mình (tránh tự khoá tài khoản)
    fields.role.disabled = Boolean(user && isMe(user));
    fields.status.disabled = Boolean(user && isMe(user));
    $("grade-list").innerHTML = [...new Set(users.map((u) => u.grade).filter((g) => GRADE_PATTERN.test(g)))].map((g) => `<option value="${escapeHtml(g)}"></option>`).join("");
    syncGradeField();
    modal.hidden = false;
    fields.name.focus();
  }

  function closeForm() {
    modal.hidden = true;
    $("add-user").focus();
  }

  async function submitForm(e) {
    e.preventDefault();
    const email = fields.email.value.trim().toLowerCase();
    const ok = F.validate([
      { input: fields.name, check: (v) => (v.length < 2 ? "Họ tên cần ít nhất 2 ký tự." : /\d/.test(v) ? "Họ tên không chứa chữ số." : "") },
      {
        input: fields.email,
        check: (v) =>
          !v
            ? "Vui lòng nhập email."
            : !F.isValidEmail(v)
              ? "Email không hợp lệ."
              : users.some((u) => u.id !== editingId && String(u.email).toLowerCase() === v.toLowerCase())
                ? "Email này đã có tài khoản khác dùng."
                : "",
      },
      {
        input: fields.grade,
        check: (v) => (fields.role.value === "student" && !GRADE_PATTERN.test(v.toUpperCase()) ? "Lớp phải có dạng 10A1, 11A2, 12A3…" : ""),
      },
    ]);
    if (!ok) return;

    const role = fields.role.value;
    const payload = {
      name: fields.name.value.trim().replace(/\s+/g, " "),
      email,
      role,
      grade: role === "student" ? fields.grade.value.trim().toUpperCase() : fields.grade.value.trim() || (role === "admin" ? "Toàn trường" : "Khối 10-12"),
      status: fields.status.value,
    };
    F.setLoading($("user-save"), true);
    try {
      if (editingId != null) {
        const user = users.find((u) => u.id === editingId);
        if (isMe(user)) {
          delete payload.role;
          delete payload.status;
        }
        Object.assign(user, (await SportCoachAPI.update("users", editingId, payload)) || payload);
        SportCoachUI.showToast(`Đã cập nhật tài khoản ${payload.name}`);
      } else {
        users.push(await SportCoachAPI.create("users", { ...payload, createdAt: new Date().toISOString() }));
        filters.status = "";
        $("f-status").value = "";
        page = 1;
        SportCoachUI.showToast(`Đã tạo tài khoản ${payload.name}`);
      }
      closeForm();
      renderTable();
    } catch (err) {
      SportCoachUI.showToast("Lưu không thành công. Vui lòng thử lại.");
    } finally {
      F.setLoading($("user-save"), false);
    }
  }

  // ======================= Gắn sự kiện & tải dữ liệu =======================
  function bind() {
    $("add-user").addEventListener("click", () => openForm(null));
    $("user-cancel").addEventListener("click", closeForm);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeForm();
    });
    modal.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeForm();
    });
    form.addEventListener("submit", submitForm);
    fields.role.addEventListener("change", syncGradeField);

    let timer = null;
    $("f-search").addEventListener("input", (e) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        filters.search = e.target.value;
        page = 1;
        renderTable();
      }, 200);
    });
    ["role", "grade", "status"].forEach((key) =>
      $(`f-${key}`).addEventListener("change", (e) => {
        filters[key] = e.target.value;
        page = 1;
        renderTable();
      })
    );
    $("bulk-approve").addEventListener("click", () => bulk("active"));
    $("bulk-archive").addEventListener("click", () => bulk("archived"));
    $("bulk-clear").addEventListener("click", () => {
      selected.clear();
      renderTable();
      renderBulk();
    });
    $("tab-users").addEventListener("click", () => showTab("users"));
    $("tab-classes").addEventListener("click", () => showTab("classes"));
  }

  async function load() {
    try {
      users = await SportCoachAPI.list("users");
      $("f-status").value = filters.status;
      renderTable();
    } catch (err) {
      SportCoachUI.renderState($("user-table"), "error", 'Không tải được danh sách người dùng. <button class="btn btn-sm" type="button" id="retry">Thử lại</button>');
      $("retry").addEventListener("click", load);
    }
  }

  bind();
  load();
})();

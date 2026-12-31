/* Ave TV - UI comum */
(function () {
  const A = window.AveAuth;
  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }
  function showMsg(el, text, type) { if (!el) return; el.className = "msg show " + (type || "info"); el.textContent = text; }
  function hideMsg(el) { if (el) { el.className = "msg"; el.textContent = ""; } }
  function escapeHtml(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"); }

  function updateNav() {
    const session = A.getSession();
    qsa("[data-auth='guest']").forEach((el) => { el.style.display = session ? "none" : ""; });
    qsa("[data-auth='user']").forEach((el) => { el.style.display = session ? "" : "none"; });
    qsa("[data-user-name]").forEach((el) => { el.textContent = session ? session.name : ""; });
    qsa("[data-user-email]").forEach((el) => { el.textContent = session ? session.email : ""; });
    qsa("[data-user-role]").forEach((el) => {
      if (!session) { el.textContent = "Visitante"; el.className = "role-badge guest"; return; }
      el.textContent = A.roleLabel(session.role);
      el.className = "role-badge " + (session.role || "guest");
    });
    qsa("[data-min-role]").forEach((el) => {
      const min = el.getAttribute("data-min-role");
      el.style.display = A.hasMinRole(session, min) ? "" : "none";
    });
  }

  function bindLogout() {
    qsa("[data-action='logout']").forEach((btn) => {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        A.logout();
        window.location.href = "index.html";
      });
    });
  }

  function protectPage() {
    const body = document.body;
    const required = body.getAttribute("data-require-auth");
    if (!required) return;
    const session = A.requireAuth("login.html?next=" + encodeURIComponent(location.pathname.split("/").pop() + location.search));
    if (!session) return;
    const min = body.getAttribute("data-min-role");
    if (min && !A.hasMinRole(session, min)) {
      const box = qs("#access-denied");
      const main = qs("#protected-content");
      if (main) main.style.display = "none";
      if (box) { box.style.display = "block"; const r = qs("#access-denied-role"); if (r) r.textContent = A.roleLabel(min); }
    }
  }

  function initLoginForm() {
    const form = qs("#login-form");
    if (!form) return;
    const msg = qs("#login-msg");
    const params = new URLSearchParams(location.search);
    const next = params.get("next");
    form.addEventListener("submit", function (e) {
      e.preventDefault(); hideMsg(msg);
      const res = A.login(qs("#email").value, qs("#password").value);
      if (!res.ok) { showMsg(msg, res.error, "error"); return; }
      showMsg(msg, "Entrada efetuada com sucesso. A redirecionar...", "ok");
      setTimeout(function () { window.location.href = next || "painel.html"; }, 500);
    });
  }

  function initRegisterForm() {
    const form = qs("#register-form");
    if (!form) return;
    const msg = qs("#register-msg");
    form.addEventListener("submit", function (e) {
      e.preventDefault(); hideMsg(msg);
      const name = qs("#name").value;
      const email = qs("#email").value;
      const password = qs("#password").value;
      const confirm = qs("#password2").value;
      const role = qs("#role") ? qs("#role").value : "cliente";
      if (password !== confirm) { showMsg(msg, "As palavras-passe não coincidem.", "error"); return; }
      const res = A.register({ name, email, password, role });
      if (!res.ok) { showMsg(msg, res.error, "error"); return; }
      showMsg(msg, "Conta criada com sucesso. A redirecionar...", "ok");
      setTimeout(function () { window.location.href = "painel.html"; }, 600);
    });
  }

  function initRecoverForm() {
    const form = qs("#recover-form");
    if (!form) return;
    const msg = qs("#recover-msg");
    const resetBox = qs("#reset-box");
    const resetForm = qs("#reset-form");
    const resetMsg = qs("#reset-msg");
    let currentEmail = "";
    form.addEventListener("submit", function (e) {
      e.preventDefault(); hideMsg(msg);
      const email = qs("#recover-email").value;
      const res = A.requestPasswordReset(email);
      if (!res.ok) { showMsg(msg, res.error, "error"); return; }
      currentEmail = email.trim().toLowerCase();
      if (res.found) {
        showMsg(msg, "Código de recuperação gerado (demo): " + res.demoCode + ". Em produção este código seria enviado por e-mail.", "ok");
        if (resetBox) resetBox.style.display = "block";
      } else {
        showMsg(msg, "Se existir uma conta com esse e-mail, foi gerado um código de recuperação. (Demo: nenhuma conta encontrada para este e-mail.)", "info");
        if (resetBox) resetBox.style.display = "none";
      }
    });
    if (resetForm) {
      resetForm.addEventListener("submit", function (e) {
        e.preventDefault(); hideMsg(resetMsg);
        const code = qs("#reset-code").value;
        const p1 = qs("#reset-password").value;
        const p2 = qs("#reset-password2").value;
        if (p1 !== p2) { showMsg(resetMsg, "As palavras-passe não coincidem.", "error"); return; }
        const res = A.resetPassword(currentEmail, code, p1);
        if (!res.ok) { showMsg(resetMsg, res.error, "error"); return; }
        showMsg(resetMsg, "Palavra-passe alterada com sucesso. Já podes entrar.", "ok");
        setTimeout(function () { window.location.href = "login.html"; }, 900);
      });
    }
  }

  function initDashboard() {
    const table = qs("#users-table-body");
    if (!table) return;
    const session = A.getSession();
    if (!session) return;
    const users = A.getUsers();
    const setText = (id, v) => { const el = qs(id); if (el) el.textContent = v; };
    setText("#stat-total", users.length);
    setText("#stat-clientes", users.filter((u) => u.role === "cliente").length);
    setText("#stat-equipa", users.filter((u) => ["administrador", "gerente", "subgerente"].includes(u.role)).length);
    setText("#stat-sessao", A.roleLabel(session.role));
    const canManage = A.hasMinRole(session, "subgerente");
    const wrap = qs("#users-admin-wrap");
    if (wrap) wrap.style.display = canManage ? "" : "none";
    if (canManage) {
      table.innerHTML = users.map(function (u) {
        return "<tr><td>" + escapeHtml(u.name) + "</td><td>" + escapeHtml(u.email) + "</td><td><span class=\"role-badge " + escapeHtml(u.role) + "\">" + escapeHtml(A.roleLabel(u.role)) + "</span></td><td>" + escapeHtml(A.formatDate(u.createdAt)) + "</td></tr>";
      }).join("");
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    updateNav(); bindLogout(); protectPage(); initLoginForm(); initRegisterForm(); initRecoverForm(); initDashboard();
  });

  window.AveApp = { showMsg, hideMsg, escapeHtml };
})();
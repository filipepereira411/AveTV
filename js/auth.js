/* Ave TV - autenticação demo (localStorage) */
(function () {
  const USERS_KEY = "avetv_users";
  const SESSION_KEY = "avetv_session";
  const RESET_KEY = "avetv_resets";

  const ROLE_LABELS = {
    guest: "Visitante",
    cliente: "Cliente",
    administrador: "Administrador",
    gerente: "Gerente",
    subgerente: "Subgerente",
  };

  function uid() {
    return "u_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  }
  function normalizeEmail(email) {
    return String(email || "").trim().toLowerCase();
  }
  function loadUsers() {
    try {
      const raw = localStorage.getItem(USERS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    const seed = [
      { id: uid(), name: "Administrador Ave TV", email: "admin@avetv.pt", password: "admin123", role: "administrador", createdAt: new Date().toISOString() },
      { id: uid(), name: "Gerente de Estúdio", email: "gerente@avetv.pt", password: "gerente123", role: "gerente", createdAt: new Date().toISOString() },
      { id: uid(), name: "Subgerente de Operações", email: "subgerente@avetv.pt", password: "sub123", role: "subgerente", createdAt: new Date().toISOString() },
      { id: uid(), name: "Cliente Exemplo", email: "cliente@avetv.pt", password: "cliente123", role: "cliente", createdAt: new Date().toISOString() },
    ];
    localStorage.setItem(USERS_KEY, JSON.stringify(seed));
    return seed;
  }
  function saveUsers(users) { localStorage.setItem(USERS_KEY, JSON.stringify(users)); }
  function getUsers() { return loadUsers(); }
  function findUserByEmail(email) {
    const n = normalizeEmail(email);
    return getUsers().find((u) => normalizeEmail(u.email) === n) || null;
  }
  function safeUser(u) {
    return { id: u.id, name: u.name, email: u.email, role: u.role, createdAt: u.createdAt };
  }
  function setSession(user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ id: user.id, email: user.email, name: user.name, role: user.role, at: new Date().toISOString() }));
  }
  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      const u = getUsers().find((x) => x.id === s.id);
      if (!u) { localStorage.removeItem(SESSION_KEY); return null; }
      return { id: u.id, email: u.email, name: u.name, role: u.role };
    } catch (e) { return null; }
  }
  function register({ name, email, password, role }) {
    name = String(name || "").trim();
    email = normalizeEmail(email);
    password = String(password || "");
    role = String(role || "cliente").trim().toLowerCase();
    if (name.length < 2) return { ok: false, error: "Indica o teu nome completo." };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Indica um e-mail válido." };
    if (password.length < 6) return { ok: false, error: "A palavra-passe deve ter pelo menos 6 caracteres." };
    const allowed = ["cliente", "administrador", "gerente", "subgerente"];
    if (!allowed.includes(role)) role = "cliente";
    const users = getUsers();
    if (users.some((u) => normalizeEmail(u.email) === email)) {
      return { ok: false, error: "Já existe uma conta com este e-mail." };
    }
    const user = { id: uid(), name, email, password, role, createdAt: new Date().toISOString() };
    users.push(user);
    saveUsers(users);
    setSession(user);
    return { ok: true, user: safeUser(user) };
  }
  function login(email, password) {
    email = normalizeEmail(email);
    password = String(password || "");
    const user = findUserByEmail(email);
    if (!user || user.password !== password) {
      return { ok: false, error: "E-mail ou palavra-passe incorretos." };
    }
    setSession(user);
    return { ok: true, user: safeUser(user) };
  }
  function logout() { localStorage.removeItem(SESSION_KEY); }
  function loadResets() { try { return JSON.parse(localStorage.getItem(RESET_KEY) || "{}"); } catch (e) { return {}; } }
  function requestPasswordReset(email) {
    email = normalizeEmail(email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Indica um e-mail válido." };
    const user = findUserByEmail(email);
    if (user) {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      const resets = loadResets();
      resets[email] = { code, expires: Date.now() + 15 * 60 * 1000 };
      localStorage.setItem(RESET_KEY, JSON.stringify(resets));
      return { ok: true, demoCode: code, found: true };
    }
    return { ok: true, found: false };
  }
  function resetPassword(email, code, newPassword) {
    email = normalizeEmail(email);
    code = String(code || "").trim();
    newPassword = String(newPassword || "");
    if (newPassword.length < 6) return { ok: false, error: "A nova palavra-passe deve ter pelo menos 6 caracteres." };
    const resets = loadResets();
    const entry = resets[email];
    if (!entry || entry.code !== code || Date.now() > entry.expires) {
      return { ok: false, error: "Código inválido ou expirado. Pede uma nova recuperação." };
    }
    const users = getUsers();
    const user = users.find((u) => normalizeEmail(u.email) === email);
    if (!user) return { ok: false, error: "Conta não encontrada." };
    user.password = newPassword;
    saveUsers(users);
    delete resets[email];
    localStorage.setItem(RESET_KEY, JSON.stringify(resets));
    return { ok: true };
  }
  function requireAuth(redirectTo) {
    const s = getSession();
    if (!s) { window.location.href = redirectTo || "login.html"; return null; }
    return s;
  }
  function roleLabel(role) { return ROLE_LABELS[role] || role || "Visitante"; }
  function roleRank(role) { return ({ guest: 0, cliente: 1, subgerente: 2, gerente: 3, administrador: 4 })[role] || 0; }
  function hasMinRole(session, minRole) { return !!session && roleRank(session.role) >= roleRank(minRole); }
  function formatDate(iso) {
    try { return new Date(iso).toLocaleString("pt-PT", { dateStyle: "medium", timeStyle: "short" }); } catch (e) { return iso || ""; }
  }

  window.AveAuth = { getUsers, saveUsers, register, login, logout, getSession, requestPasswordReset, resetPassword, requireAuth, roleLabel, roleRank, hasMinRole, formatDate, safeUser };
})();
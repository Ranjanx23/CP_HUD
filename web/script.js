(() => {
  "use strict";
  const fallback = {
    platforms: [
      { id: "leetcode", name: "LeetCode", short: "LC", handle: "iyugx23", rating: 1842, label: "CONTEST RATING", state: "synced", className: "lc", ago: "4m" },
      { id: "codeforces", name: "Codeforces", short: "CF", handle: "iyugx23", rating: 1842, label: "SPECIALIST", state: "synced", className: "cf", ago: "8m" },
      { id: "codechef", name: "CodeChef", short: "CC", handle: "iyugx23", rating: 1711, label: "3★ · RATING", state: "synced", className: "cc", ago: "12m" },
      { id: "geeksforgeeks", name: "GeeksforGeeks", short: "Gf", handle: "iyugx23", rating: 438, label: "PROBLEMS SOLVED", state: "synced", className: "gfg", ago: "18m" },
      { id: "atcoder", name: "AtCoder", short: "At", handle: "iyugx23", rating: 962, label: "GRAY · RATING", state: "synced", className: "at", ago: "21m" },
    ],
    topics: [
      { name: "Arrays & Hashing", mastery: 88, ac: 82, trend: "+8%" }, { name: "Binary Search", mastery: 76, ac: 71, trend: "+5%" },
      { name: "Trees & Graphs", mastery: 64, ac: 63, trend: "+2%" }, { name: "Greedy", mastery: 57, ac: 58, trend: "−3%", down: true },
      { name: "Dynamic Programming", mastery: 43, ac: 44, trend: "−6%", down: true },
    ],
    activity: [3, 6, 4, 9, 5, 7, 4, 8, 3, 10, 6, 5, 8, 11, 4, 7, 9, 5, 12, 7, 10, 4, 8, 6, 11, 9, 5, 8, 10, 7],
  };
  const $ = (q) => document.querySelector(q);
  const stored = (key, defaultValue) => { try { return JSON.parse(localStorage.getItem(key)) ?? defaultValue; } catch { return defaultValue; } };
  const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  let dashboard = structuredClone(fallback);
  let toastTimer;

  async function loadDashboard() {
    try {
      const response = await fetch("/api/dashboard", { headers: { Accept: "application/json" } });
      if (response.ok) dashboard = await response.json();
    } catch { /* static preview works without a server */ }
    const extra = stored("cpHudHandles", []);
    dashboard.platforms = [...dashboard.platforms, ...extra];
    render();
  }

  function render() {
    $("#platform-grid").replaceChildren(...dashboard.platforms.map(platformCard));
    $("#topic-list").replaceChildren(...dashboard.topics.map(topicRow));
    const chart = $("#solve-chart");
    chart.replaceChildren(...dashboard.activity.map((value, index) => {
      const bar = document.createElement("i"); bar.className = "bar"; bar.style.height = `${Math.max(8, value / 12 * 100)}%`;
      bar.title = `${String(index + 1).padStart(2, "0")} Dec: ${value} solves`; return bar;
    }));
  }

  function platformCard(platform) {
    const card = document.createElement("article"); card.className = `platform-card ${platform.className || "custom"}`;
    const top = document.createElement("div"); top.className = "platform-top";
    const logo = document.createElement("span"); logo.className = "platform-logo"; logo.textContent = platform.short || platform.name.slice(0, 2);
    const status = document.createElement("span"); status.className = `status ${platform.state === "synced" ? "" : "off"}`; status.innerHTML = `<i></i>${platform.state === "synced" ? "SYNCED" : "MANUAL"}`;
    top.append(logo, status);
    const name = document.createElement("h3"); name.textContent = platform.name;
    const handle = document.createElement("div"); handle.className = "handle"; handle.textContent = `@${platform.handle}`;
    const mark = document.createElement("span"); mark.className = "sync-mark"; mark.textContent = `⟳ ${platform.ago || "LOCAL"}`;
    const rating = document.createElement("div"); rating.className = "platform-rating"; rating.textContent = Number(platform.rating || 0).toLocaleString();
    const label = document.createElement("small"); label.textContent = platform.label || "PROFILE SCORE"; rating.append(label);
    card.append(top, name, handle, mark, rating); card.title = `${platform.name} profile for ${platform.handle}`; return card;
  }

  function topicRow(topic) {
    const row = document.createElement("div"); row.className = "topic-row";
    const name = document.createElement("span"); name.textContent = topic.name;
    const mastery = document.createElement("span"); mastery.className = "mastery";
    const track = document.createElement("span"); track.className = "mastery-track";
    const fill = document.createElement("i"); fill.style.width = `${topic.mastery}%`; track.append(fill);
    const percentage = document.createElement("b"); percentage.textContent = `${topic.mastery}%`; mastery.append(track, percentage);
    const ac = document.createElement("strong"); ac.textContent = `${topic.ac}%`;
    const trend = document.createElement("span"); trend.className = `trend ${topic.down ? "down" : ""}`; trend.textContent = topic.trend;
    row.append(name, mastery, ac, trend); return row;
  }

  function openModal({ title, kicker = "PLAYER ACTION", content, submit = "CONFIRM", onSubmit }) {
    $("#modal-title").textContent = title; $("#modal-kicker").textContent = kicker; $("#modal-content").replaceChildren(content); $("#modal-submit").textContent = submit;
    const dialog = $("#modal"); dialog.showModal();
    const form = dialog.querySelector("form");
    form.onsubmit = async (event) => {
      if (event.submitter?.id !== "modal-submit") return;
      event.preventDefault();
      try { await onSubmit(); dialog.close(); } catch (error) { notify(error.message || "Could not save that action."); }
    };
  }
  function field(labelText, input) { const wrap = document.createElement("div"); const label = document.createElement("label"); label.textContent = labelText; label.htmlFor = input.id; wrap.append(label, input); return wrap; }
  function notify(message) { const toast = $("#toast"); toast.textContent = message; toast.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("show"), 2600); }

  let adminPage = 1;
  let adminSearchTimer;
  const adminLimit = 25;
  const adminNav = $("#admin-nav");
  let adminIdentityEmail = "";
  async function adminRequest(path, options = {}) {
    const token = sessionStorage.getItem("cpHudAccess");
    if (!token) throw new Error("Sign in again to use the admin panel.");
    const response = await fetch(path, { ...options, headers: { Accept: "application/json", ...(options.headers || {}), Authorization: `Bearer ${token}` } });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(response.status === 403 ? "This signed-in account is not on the verified admin allowlist." : result.message || "The admin request could not be completed.");
    return result;
  }
  async function checkAdminAccess(token) {
    adminNav.hidden = true; $("#admin-rail-label").hidden = true;
    if (!token) return;
    try {
      const response = await fetch("/api/admin/me", { headers: { Authorization: `Bearer ${token}` } });
      if (!response.ok) return;
      const identity = await response.json();
      if (identity.isAdmin) { adminIdentityEmail = identity.email; adminNav.hidden = false; $("#admin-rail-label").hidden = false; }
    } catch { /* an unavailable admin check never exposes the navigation */ }
  }
  function adminSetNotice(message, isError = false) { const node = $("#admin-notice"); node.textContent = message; node.classList.toggle("error", isError); }
  function adminMetric(label, value) { const card = document.createElement("article"); card.className = "admin-metric"; const caption = document.createElement("small"); caption.textContent = label; const number = document.createElement("b"); number.textContent = Number(value || 0).toLocaleString(); card.append(caption, number); return card; }
  function adminRenderAudit(items) {
    const list = $("#admin-audit-list");
    if (!items.length) { list.textContent = "No matching audit events."; return; }
    list.replaceChildren(...items.map((item) => {
      const row = document.createElement("div"); row.className = "admin-audit-row";
      const action = document.createElement("b"); action.textContent = item.action;
      const details = document.createElement("span"); details.textContent = [item.subject, item.userId && `user ${item.userId}`, item.metadata && JSON.stringify(item.metadata)].filter(Boolean).join(" · ") || "No additional details";
      const date = document.createElement("time"); date.dateTime = item.createdAt; date.textContent = new Date(item.createdAt).toLocaleString();
      row.append(action, details, date); return row;
    }));
  }
  async function loadAdminAudit() {
    const action = $("#admin-audit-filter").value;
    const result = await adminRequest(`/api/admin/audit?limit=50${action ? `&action=${encodeURIComponent(action)}` : ""}`);
    adminRenderAudit(result.items);
  }
  async function loadAdminUsers() {
    const search = $("#admin-search").value.trim();
    const result = await adminRequest(`/api/admin/users?page=${adminPage}&limit=${adminLimit}${search ? `&search=${encodeURIComponent(search)}` : ""}`);
    const body = $("#admin-user-rows");
    if (!result.items.length) { const row = document.createElement("tr"); const cell = document.createElement("td"); cell.colSpan = 5; cell.textContent = "No player accounts match this search."; row.append(cell); body.replaceChildren(row); }
    else body.replaceChildren(...result.items.map((user) => {
      const row = document.createElement("tr");
      const account = document.createElement("td"); account.className = "admin-user-email"; const primary = user.emails.find((email) => email.isPrimary) || user.emails[0]; account.textContent = primary?.email || "No email";
      if (user.emails.length > 1) { const extra = document.createElement("small"); extra.textContent = `+ ${user.emails.length - 1} linked email${user.emails.length === 2 ? "" : "s"}`; account.append(extra); }
      const platforms = document.createElement("td"); platforms.textContent = String(user.platformCount);
      const sessions = document.createElement("td"); sessions.textContent = String(user.sessionCount);
      const created = document.createElement("td"); created.textContent = new Date(user.createdAt).toLocaleDateString();
      const actions = document.createElement("td"); const select = document.createElement("button"); select.type = "button"; select.className = "admin-select-user"; select.textContent = "VIEW"; select.addEventListener("click", () => loadAdminUser(user.id)); actions.append(select);
      row.append(account, platforms, sessions, created, actions); return row;
    }));
    $("#admin-page").textContent = `PAGE ${result.page} · ${result.total.toLocaleString()} ACCOUNTS`;
    $("#admin-prev").disabled = result.page <= 1;
    $("#admin-next").disabled = result.page * result.limit >= result.total;
  }
  function adminDetailLine(label, value) { const line = document.createElement("div"); line.className = "admin-detail-line"; const caption = document.createElement("small"); caption.textContent = label; const text = document.createElement("b"); text.textContent = value; line.append(caption, text); return line; }
  async function loadAdminUser(userId) {
    try {
      const user = await adminRequest(`/api/admin/users/${encodeURIComponent(userId)}`);
      const panel = $("#admin-user-detail"); panel.className = "admin-user-summary";
      const primary = user.emails.find((email) => email.isPrimary)?.email || user.emails[0]?.email || "No email";
      panel.replaceChildren(adminDetailLine("PRIMARY ACCOUNT", primary), adminDetailLine("USER ID", user.id), adminDetailLine("JOINED", new Date(user.createdAt).toLocaleString()));
      const emailsTitle = document.createElement("small"); emailsTitle.textContent = "LINKED EMAILS"; panel.append(emailsTitle);
      const emails = document.createElement("div"); emails.className = "admin-detail-list";
      user.emails.forEach((email) => { const row = document.createElement("div"); row.className = "admin-detail-row"; row.textContent = `${email.email} · ${email.isVerified ? "VERIFIED" : "UNVERIFIED"}${email.isPrimary ? " · PRIMARY" : ""}`; emails.append(row); }); panel.append(emails);
      const platformTitle = document.createElement("small"); platformTitle.textContent = `LINKED PLATFORMS · ${user.platforms.length}`; panel.append(platformTitle);
      const platforms = document.createElement("div"); platforms.className = "admin-detail-list";
      user.platforms.forEach((platform) => { const row = document.createElement("div"); row.className = "admin-detail-row"; row.textContent = `${platform.platform} / @${platform.username} · ${platform.syncStatus}${platform.lastSyncedAt ? ` · ${new Date(platform.lastSyncedAt).toLocaleString()}` : ""}`; platforms.append(row); });
      if (!user.platforms.length) platforms.textContent = "No linked platforms."; panel.append(platforms);
      const sessionTitle = document.createElement("small"); sessionTitle.textContent = `ACTIVE SESSIONS · ${user.sessions.length}`; panel.append(sessionTitle);
      const sessions = document.createElement("div"); sessions.className = "admin-detail-list";
      user.sessions.forEach((session) => { const row = document.createElement("div"); row.className = "admin-detail-row"; row.textContent = `${session.userAgent || "Unknown client"} · expires ${new Date(session.expiresAt).toLocaleString()}`; sessions.append(row); });
      if (!user.sessions.length) sessions.textContent = "No active sessions."; panel.append(sessions);
      const revoke = document.createElement("button"); revoke.type = "button"; revoke.className = "admin-action-button"; revoke.textContent = "REVOKE ALL SESSIONS"; revoke.disabled = user.sessions.length === 0;
      revoke.addEventListener("click", async () => {
        if (!window.confirm(`Revoke all active sessions for ${primary}? They will need to sign in again.`)) return;
        try { const result = await adminRequest(`/api/admin/users/${encodeURIComponent(user.id)}/revoke-sessions`, { method: "POST" }); notify(`${result.revoked} session${result.revoked === 1 ? "" : "s"} revoked.`); await loadAdminUser(user.id); await loadAdminUsers(); await loadAdminAudit(); }
        catch (error) { adminSetNotice(error.message, true); }
      }); panel.append(revoke);
    } catch (error) { adminSetNotice(error.message, true); }
  }
  async function loadAdminPanel() {
    adminSetNotice("Loading accounts, active sessions, and security events…");
    try {
      const [overview] = await Promise.all([adminRequest("/api/admin/overview"), loadAdminUsers(), loadAdminAudit()]);
      $("#admin-metrics").replaceChildren(adminMetric("PLAYER ACCOUNTS", overview.users), adminMetric("LINKED PLATFORMS", overview.linkedPlatforms), adminMetric("ACTIVE SESSIONS", overview.activeSessions));
      adminSetNotice(`Admin access verified for ${adminIdentityEmail} · refreshed ${new Date().toLocaleTimeString()}.`);
    } catch (error) { adminSetNotice(error.message, true); }
  }

  $("#add-handle").addEventListener("click", () => {
    const name = document.createElement("input"); name.id = "custom-name"; name.maxLength = 30; name.placeholder = "e.g. HackerRank"; name.required = true;
    const handle = document.createElement("input"); handle.id = "custom-handle"; handle.maxLength = 64; handle.placeholder = "your-handle"; handle.required = true; handle.pattern = "[A-Za-z0-9_.-]+";
    const score = document.createElement("input"); score.id = "custom-score"; score.type = "number"; score.min = "0"; score.max = "100000000"; score.value = "0";
    const hint = document.createElement("p"); hint.className = "modal-hint"; hint.textContent = "Custom accounts are stored in this browser as manual entries until a connector is configured.";
    const content = document.createElement("div"); content.append(field("Platform name", name), field("Public handle", handle), field("Rating or solved count", score), hint);
    openModal({ title: "Add arena handle", content, submit: "ADD PLATFORM", onSubmit: () => {
      const entry = { id: `custom-${Date.now()}`, name: name.value.trim(), short: name.value.trim().slice(0, 2).toUpperCase(), handle: handle.value.trim(), rating: Number(score.value), label: "MANUAL PROFILE", state: "manual", className: "custom", ago: "LOCAL" };
      const extras = stored("cpHudHandles", []); if (extras.some((item) => item.name.toLowerCase() === entry.name.toLowerCase() && item.handle.toLowerCase() === entry.handle.toLowerCase())) throw new Error("That platform handle is already on this dashboard.");
      extras.push(entry); save("cpHudHandles", extras); dashboard.platforms.push(entry); render(); notify(`${entry.name} handle added.`);
    }});
  });

  $("#open-note").addEventListener("click", () => {
    const note = document.createElement("textarea"); note.id = "mistake-note"; note.maxLength = 5000; note.placeholder = "Paste a failed submission or describe the contest moment…"; note.required = true;
    const kind = document.createElement("select"); kind.id = "mistake-type";
    [["edge_case", "Edge case"], ["off_by_one", "Off-by-one"], ["complexity", "Complexity mismatch"], ["overflow", "Overflow"], ["implementation", "Implementation / other"]].forEach(([value, label]) => { const option = document.createElement("option"); option.value = value; option.textContent = label; kind.append(option); });
    const hint = document.createElement("p"); hint.className = "modal-hint"; hint.textContent = "This demo saves notes locally and offers a structured prompt. No AI service or code execution is connected.";
    const content = document.createElement("div"); content.append(field("Mistake category", kind), field("Notes / submission", note), hint);
    openModal({ title: "Logic & mistake logger", kicker: "CONTEST REVIEW", content, submit: "SAVE REVIEW", onSubmit: async () => {
      const entry = { category: kind.value, text: note.value.trim(), createdAt: new Date().toISOString() };
      const notes = stored("cpHudNotes", []); notes.unshift(entry); save("cpHudNotes", notes.slice(0, 50));
      try { await fetch("/api/coach/notes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(entry) }); } catch { /* local copy is still saved */ }
      notify("Review saved. Check edge cases and complexity before the next round.");
    }});
  });

  $("#sync-all").addEventListener("click", async () => {
    const button = $("#sync-all"); button.disabled = true; button.querySelector("small").textContent = "SYNCING…";
    try { const response = await fetch("/api/sync", { method: "POST" }); if (!response.ok) throw new Error(); const result = await response.json(); $("#sync-time").textContent = "JUST NOW"; notify(`Sync complete · ${result.synced} fixture profiles refreshed.`); }
    catch { $("#sync-time").textContent = "OFFLINE"; notify("Demo sync unavailable. Displaying cached fixture data."); }
    finally { button.disabled = false; }
  });

  $("#export-data").addEventListener("click", () => {
    const payload = { exportedAt: new Date().toISOString(), dashboard, customHandles: stored("cpHudHandles", []), mistakeNotes: stored("cpHudNotes", []) };
    const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" })); link.download = "cp-hud-export.json"; link.click(); URL.revokeObjectURL(link.href); notify("Dashboard JSON exported.");
  });

  $("#import-data").addEventListener("click", () => $("#import-file").click());
  $("#import-file").addEventListener("change", async (event) => {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file) return;
    if (file.size > 1_000_000) return notify("Import file is too large (1 MB maximum).");
    try {
      const payload = JSON.parse(await file.text());
      if (!payload || !Array.isArray(payload.customHandles)) throw new Error("Expected a CP HUD JSON export with customHandles.");
      const valid = payload.customHandles.filter((item) => item && typeof item.name === "string" && item.name.trim().length <= 30 && typeof item.handle === "string" && /^[A-Za-z0-9_.-]{1,64}$/.test(item.handle) && Number.isFinite(Number(item.rating)) && Number(item.rating) >= 0).slice(0, 50).map((item) => ({
        id: `custom-import-${Math.random().toString(36).slice(2, 10)}`, name: item.name.trim(), short: item.name.trim().slice(0, 2).toUpperCase(), handle: item.handle, rating: Math.min(Number(item.rating), 100_000_000), label: "MANUAL PROFILE", state: "manual", className: "custom", ago: "LOCAL",
      }));
      if (!valid.length && payload.customHandles.length) throw new Error("No valid custom handle entries were found.");
      save("cpHudHandles", valid);
      if (Array.isArray(payload.mistakeNotes)) save("cpHudNotes", payload.mistakeNotes.filter((note) => note && typeof note.text === "string" && note.text.length <= 5000).slice(0, 50));
      dashboard.platforms = dashboard.platforms.filter((item) => !String(item.id).startsWith("custom-"));
      dashboard.platforms.push(...valid); render(); notify(`Imported ${valid.length} custom handle${valid.length === 1 ? "" : "s"}.`);
    } catch (error) { notify(error instanceof SyntaxError ? "That file is not valid JSON." : error.message || "Import failed."); }
  });

  const motionToggle = $("#motion-toggle");
  const motionOff = stored("cpHudMotionOff", window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  document.body.classList.toggle("reduce-motion", motionOff); motionToggle.setAttribute("aria-pressed", String(motionOff));
  motionToggle.addEventListener("click", () => { const off = !document.body.classList.contains("reduce-motion"); document.body.classList.toggle("reduce-motion", off); motionToggle.setAttribute("aria-pressed", String(off)); save("cpHudMotionOff", off); notify(off ? "Motion reduced." : "Motion effects enabled."); });

  document.querySelectorAll(".period-switch button").forEach((button) => button.addEventListener("click", () => {
    document.querySelectorAll(".period-switch button").forEach((item) => item.classList.toggle("selected", item === button));
    const range = button.textContent.trim();
    const multiplier = range === "90D" ? 3 : range === "ALL" ? 6 : 1;
    const bars = [...document.querySelectorAll("#solve-chart .bar")];
    bars.forEach((bar, index) => { const value = dashboard.activity[index] || 0; bar.style.height = `${Math.max(8, Math.min(100, (value / 12) * 100 / multiplier + (range === "ALL" ? 5 : 0)))}%`; });
    $(".solve-panel .big-number").innerHTML = `${range === "30D" ? "142" : range === "90D" ? "386" : "1,248"} <span>PROBLEMS</span>`;
    $(".solve-panel .mini-cap .positive").textContent = range === "30D" ? "+18.6% ▲" : range === "90D" ? "+14.2% ▲" : "+9.8% ▲";
  }));
  document.querySelectorAll(".nav-link").forEach((link) => link.addEventListener("click", () => {
    document.querySelectorAll(".nav-link").forEach((item) => item.classList.toggle("active", item === link));
    if (link !== adminNav) $("#admin-panel").hidden = true;
  }));
  adminNav.addEventListener("click", (event) => {
    event.preventDefault();
    if (adminNav.hidden) return;
    $("#admin-panel").hidden = false;
    loadAdminPanel();
    $("#admin-panel").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  $("#admin-refresh").addEventListener("click", loadAdminPanel);
  $("#admin-search").addEventListener("input", () => { clearTimeout(adminSearchTimer); adminPage = 1; adminSearchTimer = setTimeout(() => loadAdminUsers().catch((error) => adminSetNotice(error.message, true)), 220); });
  $("#admin-prev").addEventListener("click", () => { if (adminPage > 1) { adminPage -= 1; loadAdminUsers().catch((error) => adminSetNotice(error.message, true)); } });
  $("#admin-next").addEventListener("click", () => { adminPage += 1; loadAdminUsers().catch((error) => adminSetNotice(error.message, true)); });
  $("#admin-audit-filter").addEventListener("change", () => loadAdminAudit().catch((error) => adminSetNotice(error.message, true)));
  let registerMode = false;
  const gate = $("#auth-gate");
  function showDashboard(token) { gate.hidden = true; document.querySelector(".rail").hidden = false; document.querySelector(".main").hidden = false; checkAdminAccess(token || sessionStorage.getItem("cpHudAccess")); }
  if (sessionStorage.getItem("cpHudAccess")) showDashboard(sessionStorage.getItem("cpHudAccess"));
  else { document.querySelector(".rail").hidden = true; document.querySelector(".main").hidden = true; }
  $("#auth-switch").addEventListener("click", () => {
    registerMode = !registerMode;
    $("#auth-mode-label").textContent = registerMode ? "NEW PLAYER · ACCOUNT SETUP" : "PLAYER ACCESS · SECURE SIGN IN";
    $("#auth-title").textContent = registerMode ? "Start your climb." : "Welcome back.";
    $("#auth-description").textContent = registerMode ? "Create an account to connect your arenas and track your progress." : "Sign in to open your competitive command center.";
    $("#auth-submit").innerHTML = registerMode ? "CREATE ACCOUNT <span>↗</span>" : "SIGN IN <span>↗</span>";
    $("#auth-switch").innerHTML = registerMode ? "Already have an account? Sign in <span>→</span>" : "Create your player account <span>→</span>";
    $("#auth-password").autocomplete = registerMode ? "new-password" : "current-password";
    $("#forgot-password").hidden = registerMode;
    $("#auth-error").textContent = "";
  });
  $("#password-toggle").addEventListener("click", (event) => { const input = $("#auth-password"); const show = input.type === "password"; input.type = show ? "text" : "password"; event.currentTarget.textContent = show ? "HIDE" : "SHOW"; event.currentTarget.setAttribute("aria-label", show ? "Hide password" : "Show password"); });
  $("#forgot-password").addEventListener("click", () => { $("#auth-error").textContent = "If this account exists, password reset instructions will be sent when email delivery is configured."; });
  $("#auth-form").addEventListener("submit", async (event) => {
    event.preventDefault(); const button = $("#auth-submit"); const error = $("#auth-error"); error.textContent = ""; button.disabled = true;
    try {
      const email = $("#auth-email").value.trim();
      const allowedProviders = new Set(["gmail.com","googlemail.com","yahoo.com","yahoo.co.uk","yahoo.ca","yahoo.in","ymail.com","zoho.com","zohomail.com","outlook.com","hotmail.com","hotmail.co.uk","live.com","live.co.uk","icloud.com","me.com","mac.com","proton.me","protonmail.com","pm.me","aol.com","gmx.com","gmx.net","mail.com","yandex.com","yandex.ru","fastmail.com"]);
      if (!allowedProviders.has(email.toLowerCase().split("@").pop())) throw new Error("Use an email from a supported provider: Gmail, Yahoo, Zoho, Outlook, iCloud, Proton Mail, AOL, GMX, or Fastmail.");
      const response = await fetch(`/api/auth/${registerMode ? "register" : "login"}`, {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:$("#auth-email").value.trim(),password:$("#auth-password").value})});
      const result = await response.json().catch(() => ({}));
      if (registerMode) { if (!response.ok) throw new Error(result.message || (result.error === "account_exists" ? "An account already exists for this email. Sign in instead." : "Could not create account.")); error.textContent = result.message || "Account request received. Verify your email before signing in."; return; }
      if (!response.ok) throw new Error(result.message || (result.error === "account_not_found" ? "No CP HUD account exists for this email. Create an account first." : result.error === "invalid_password" ? "The password is incorrect for this account." : result.error === "email_not_verified" ? "Verify your email before signing in." : "Could not sign in."));
      sessionStorage.setItem("cpHudAccess", result.accessToken); showDashboard(result.accessToken); notify("Welcome back. Player profile unlocked.");
    } catch (err) { error.textContent = err instanceof TypeError ? "CP HUD can’t reach the account service right now. Start the API and try again." : err.message || "Sign in failed. Try again."; }
    finally { button.disabled = false; }
  });
  async function googleCredential(response) {
    const error = $("#auth-error"); error.textContent = "";
    try {
      const result = await fetch("/api/auth/google", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential:response.credential})});
      const data = await result.json().catch(() => ({}));
      if (!result.ok) throw new Error(data.message || (data.error === "google_auth_not_configured" ? "Google sign-in is not configured on the server yet." : "Google sign-in could not be completed."));
      sessionStorage.setItem("cpHudAccess", data.accessToken); showDashboard(data.accessToken); notify("Google account verified. Welcome to CP HUD.");
    } catch (err) { error.textContent = err instanceof TypeError ? "CP HUD can’t reach the account service right now. Start the API and try again." : err.message || "Google sign-in failed."; }
  }
  const googleClientId = "509638593135-albh5q2pv6dtgcajhemm9djksvsrdc04.apps.googleusercontent.com";
  const googleBoot = setInterval(() => {
    if (!window.google?.accounts?.id) return;
    clearInterval(googleBoot);
    window.google.accounts.id.initialize({client_id:googleClientId,callback:googleCredential,auto_select:false});
    window.google.accounts.id.renderButton($("#google-signin"),{type:"standard",theme:"filled_black",size:"large",shape:"rectangular",text:"continue_with",width:340});
  },100);
  setTimeout(() => clearInterval(googleBoot),10000);
  $("#auth-legal a").addEventListener("click", (event) => { event.preventDefault(); $("#auth-error").textContent = "Security: Argon2id passwords, verified email login, rotated HttpOnly sessions, CSRF checks, and audit logging."; });
  async function runJava() {
    const output = $("#compiler-output");
    const buttons = [$("#run-sample"), $("#submit-sample")];
    const token = sessionStorage.getItem("cpHudAccess");
    output.dataset.state = "running";
    output.textContent = "Compiling and running Java…";
    buttons.forEach((button) => { button.disabled = true; });
    try {
      const response = await fetch("/api/compiler/run", {
        method: "POST",
        headers: {"Content-Type":"application/json", ...(token ? {Authorization:`Bearer ${token}`} : {})},
        body: JSON.stringify({language:"java", code:$("#java-code").value, stdin:$("#java-stdin").value})
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || (response.status === 401 ? "Sign in again to use the Java compiler." : "The Java compiler could not run this code."));
      const compileText = result.compile?.output || "";
      const runText = result.run?.output || result.run?.stdout || result.run?.stderr || "Program finished with no output.";
      const failed = (result.compile?.code != null && result.compile.code !== 0) || (result.run?.code != null && result.run.code !== 0) || result.run?.signal;
      output.textContent = [compileText && `COMPILER\n${compileText}`, runText && `OUTPUT\n${runText}`].filter(Boolean).join("\n\n");
      output.dataset.state = failed ? "error" : "success";
    } catch (error) {
      output.textContent = error instanceof TypeError ? "Could not reach CP HUD. Check the API deployment and try again." : error.message || "Java compiler request failed.";
      output.dataset.state = "error";
    } finally { buttons.forEach((button) => { button.disabled = false; }); }
  }
  $("#run-sample").addEventListener("click", runJava);
  $("#submit-sample").addEventListener("click", () => {
    const output = $("#compiler-output");
    output.textContent = "Output cleared. Ready to compile Java.";
    output.dataset.state = "";
  });
  $("#java-code").addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") { event.preventDefault(); runJava(); }
  });
  loadDashboard();
})();

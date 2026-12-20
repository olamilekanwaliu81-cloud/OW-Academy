// ===== OW Digital Publishing Academy, Participant Management =====
//
// ============================ CONFIG ============================
// Optional admin code. If set (e.g. "OWADMIN2026"), you must enter it to open this page.
// Convenience gate only, NOT real security. Participant data lives in THIS browser's
// localStorage, it never leaves your machine. Export regularly to back it up.
const ADMIN_CODE = "";
const WEEKS = 8;
// ===============================================================

const KEY = "ow_academy_participants";
const APP_KEY = "ow_academy_applications"; // written by register.js
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const uid = () => "p_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

let DATA = load();

function load() {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; }
}
function save() { localStorage.setItem(KEY, JSON.stringify(DATA)); }

function blankWeeks() { return Array.from({ length: WEEKS }, () => false); }
function normalise(p) {
  return {
    id: p.id || uid(),
    fullname: p.fullname || "",
    email: p.email || "",
    whatsapp: p.whatsapp || "",
    location: p.location || "",
    track: p.track || "",
    cohort: p.cohort || "",
    status: p.status || "Applied",
    attendance: Array.isArray(p.attendance) ? p.attendance.slice(0, WEEKS) : blankWeeks(),
    assignments: Array.isArray(p.assignments) ? p.assignments.slice(0, WEEKS) : blankWeeks(),
    skills: Array.isArray(p.skills) ? p.skills : (p.skills ? String(p.skills).split(",").map((s) => s.trim()).filter(Boolean) : []),
    readiness: p.readiness || "Not ready",
    notes: p.notes || "",
    createdAt: p.createdAt || new Date().toISOString(),
    source: p.source || "manual",
  };
}
const count = (arr) => (arr || []).filter(Boolean).length;

// ---------- Supabase persistence (used when configured; else localStorage) ----------
const dbReady = () => (window.OWDB && OWDB.ready);
const isUuid = (id) => /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(id || ""));
function dbToLocal(row) {
  return normalise({
    id: row.id, fullname: row.fullname, email: row.email, whatsapp: row.whatsapp,
    location: row.location, track: row.track, cohort: row.cohort, status: row.status,
    attendance: row.attendance, assignments: row.assignments, skills: row.skills,
    readiness: row.readiness, notes: row.notes, source: row.source, createdAt: row.created_at,
  });
}
function toDbRow(p) {
  const row = {
    fullname: p.fullname, email: p.email, whatsapp: p.whatsapp, location: p.location,
    track: p.track, cohort: p.cohort, status: p.status,
    attendance: p.attendance, assignments: p.assignments, skills: p.skills,
    readiness: p.readiness, notes: p.notes, source: p.source, updated_at: new Date().toISOString(),
  };
  if (isUuid(p.id)) row.id = p.id; // existing row → update; otherwise the DB generates the id
  return row;
}
async function persistUpsert(rec) {
  if (dbReady()) {
    const local = dbToLocal(await OWDB.upsertParticipant(toDbRow(rec)));
    const i = DATA.findIndex((x) => x.id === local.id);
    if (i >= 0) DATA[i] = local; else DATA.push(local);
    return local;
  }
  const i = DATA.findIndex((x) => x.id === rec.id);
  if (i >= 0) DATA[i] = rec; else DATA.push(rec);
  save();
  return rec;
}
async function persistDelete(id) {
  if (dbReady()) await OWDB.deleteParticipant(id);
  DATA = DATA.filter((x) => x.id !== id);
  if (!dbReady()) save();
}

// ---------- Import applications from the registration page ----------
async function importApplications() {
  let apps = [];
  if (dbReady()) {
    try { apps = await OWDB.listApplications(); } catch (e) { toast("Could not read applications: " + e.message); return; }
  } else {
    try { apps = JSON.parse(localStorage.getItem(APP_KEY) || "[]"); } catch (e) {}
  }
  if (!apps.length) { toast("No saved applications found."); return; }
  const seen = new Set(DATA.map((p) => (p.email || "").toLowerCase()).filter(Boolean));
  let added = 0;
  for (const a of apps) {
    const em = (a.email || "").toLowerCase();
    if (em && seen.has(em)) continue;
    const rec = normalise({
      fullname: a.fullname, email: a.email, whatsapp: a.whatsapp, location: a.location,
      track: a.track, status: "Applied", notes: a.motivation ? ("Applied: " + a.motivation) : "",
      createdAt: a.submittedAt || a.created_at, source: "registration",
    });
    try { await persistUpsert(rec); if (em) seen.add(em); added++; }
    catch (e) { console.warn("import row failed", e); }
  }
  render();
  toast(added ? `Imported ${added} new application(s).` : "No new applications to import.");
}

// ---------- Rendering ----------
function suggestReadiness(p) {
  const a = count(p.attendance), s = count(p.assignments);
  if (s >= 6 && a >= 6) return "Ready";
  if (s >= 3 || a >= 4) return "Developing";
  return "Not ready";
}
function readinessClass(r) { return r === "Ready" ? "ok" : r === "Developing" ? "warn" : "muted"; }
function statusClass(s) { return (s === "Active" || s === "Enrolled") ? "ok" : s === "Completed" ? "info" : s === "Withdrawn" ? "muted" : "warn"; }

function renderStats() {
  const total = DATA.length;
  const active = DATA.filter((p) => p.status === "Active" || p.status === "Enrolled").length;
  const ready = DATA.filter((p) => p.readiness === "Ready").length;
  const avgAtt = total ? Math.round((DATA.reduce((n, p) => n + count(p.attendance), 0) / (total * WEEKS)) * 100) : 0;
  const tiles = [
    { n: total, l: "Participants" },
    { n: active, l: "Enrolled / active" },
    { n: ready, l: "Ready for projects" },
    { n: avgAtt + "%", l: "Avg attendance" },
  ];
  $("#stats").innerHTML = tiles.map((t) => `<div class="stat"><span class="stat__n">${t.n}</span><span class="stat__l">${t.l}</span></div>`).join("");
}

function cohorts() { return Array.from(new Set(DATA.map((p) => p.cohort).filter(Boolean))).sort(); }

function renderFilters() {
  const sel = $("#filterCohort"), cur = sel.value;
  sel.innerHTML = '<option value="">All cohorts</option>' + cohorts().map((c) => `<option ${c === cur ? "selected" : ""}>${esc(c)}</option>`).join("");
  $("#cohortList").innerHTML = cohorts().map((c) => `<option value="${esc(c)}">`).join("");
}

function filtered() {
  const q = $("#search").value.trim().toLowerCase();
  const fc = $("#filterCohort").value, fs = $("#filterStatus").value, fr = $("#filterReadiness").value;
  return DATA.filter((p) => {
    if (fc && p.cohort !== fc) return false;
    if (fs && p.status !== fs) return false;
    if (fr && p.readiness !== fr) return false;
    if (q && !(`${p.fullname} ${p.email} ${p.whatsapp}`.toLowerCase().includes(q))) return false;
    return true;
  });
}

function renderTable() {
  const rows = filtered();
  const tbody = $("#ptbody");
  tbody.innerHTML = rows.map((p) => `
    <tr data-id="${p.id}">
      <td>
        <div class="pname">${esc(p.fullname) || "<em>Unnamed</em>"}</div>
        <div class="pmeta">${esc(p.email || p.whatsapp || "")}</div>
      </td>
      <td>${p.cohort ? esc(p.cohort) : '<span class="pmeta">-</span>'}</td>
      <td><span class="pill pill--${statusClass(p.status)}">${esc(p.status)}</span></td>
      <td><div class="bar"><span style="width:${(count(p.attendance) / WEEKS) * 100}%"></span></div><small>${count(p.attendance)}/${WEEKS}</small></td>
      <td><div class="bar"><span style="width:${(count(p.assignments) / WEEKS) * 100}%"></span></div><small>${count(p.assignments)}/${WEEKS}</small></td>
      <td><span class="pill pill--${readinessClass(p.readiness)}">${esc(p.readiness)}</span></td>
      <td><button class="btn btn--ghost-dark btn--xs editRow">Edit</button></td>
    </tr>`).join("");
  $$(".editRow", tbody).forEach((b) => b.addEventListener("click", (e) => openDrawer(e.target.closest("tr").dataset.id)));
  $("#emptyState").hidden = DATA.length !== 0;
  $("#ptable").hidden = DATA.length === 0;
  $("#countNote").textContent = DATA.length ? `Showing ${rows.length} of ${DATA.length} participant(s).` : "";
}

function render() { renderStats(); renderFilters(); renderTable(); }

// ---------- Drawer / editor ----------
let editingId = null;

function weekToggles(hostSel, arr) {
  const host = $(hostSel);
  host.innerHTML = Array.from({ length: WEEKS }, (_, i) =>
    `<button type="button" class="wk ${arr[i] ? "on" : ""}" data-i="${i}">${i + 1}</button>`).join("");
  $$(".wk", host).forEach((b) => b.addEventListener("click", () => b.classList.toggle("on")));
}
function readToggles(hostSel) { return $$(".wk", $(hostSel)).map((b) => b.classList.contains("on")); }

function setReadiness(val) {
  $("#pForm").readiness.value = val;
  $$("#readinessPick .rp:not(.rp--suggest)").forEach((b) => b.classList.toggle("is-on", b.dataset.val === val));
}

function openDrawer(id) {
  editingId = id || null;
  const p = id ? DATA.find((x) => x.id === id) : normalise({});
  const f = $("#pForm");
  $("#drawerTitle").textContent = id ? "Edit participant" : "Add participant";
  f.id.value = p.id; f.fullname.value = p.fullname; f.email.value = p.email; f.whatsapp.value = p.whatsapp;
  f.location.value = p.location; f.track.value = p.track || ""; f.cohort.value = p.cohort;
  f.status.value = p.status; f.skills.value = (p.skills || []).join(", "); f.notes.value = p.notes;
  weekToggles("#attendanceRow", p.attendance);
  weekToggles("#assignmentsRow", p.assignments);
  setReadiness(p.readiness);
  $("#deleteBtn").style.visibility = id ? "visible" : "hidden";
  $("#drawer").hidden = false;
  document.body.style.overflow = "hidden";
  setTimeout(() => f.fullname.focus(), 50);
}
function closeDrawer() { $("#drawer").hidden = true; document.body.style.overflow = ""; editingId = null; }

async function saveFromForm(e) {
  e.preventDefault();
  const f = $("#pForm");
  if (!f.fullname.value.trim()) { f.fullname.focus(); return; }
  const existing = editingId ? DATA.find((x) => x.id === editingId) : null;
  const rec = normalise({
    id: f.id.value || uid(),
    fullname: f.fullname.value, email: f.email.value, whatsapp: f.whatsapp.value,
    location: f.location.value, track: f.track.value, cohort: f.cohort.value, status: f.status.value,
    attendance: readToggles("#attendanceRow"), assignments: readToggles("#assignmentsRow"),
    skills: f.skills.value, readiness: f.readiness.value, notes: f.notes.value,
    createdAt: existing ? existing.createdAt : new Date().toISOString(),
    source: existing ? existing.source : "manual",
  });
  const isUpdate = !!existing;
  try { await persistUpsert(rec); }
  catch (err) { toast("Save failed: " + err.message); return; }
  render(); closeDrawer();
  toast(isUpdate ? "Participant updated." : "Participant added.");
}

async function deleteCurrent() {
  if (!editingId) return;
  const p = DATA.find((x) => x.id === editingId);
  if (!confirm(`Delete ${p?.fullname || "this participant"}? This cannot be undone.`)) return;
  try { await persistDelete(editingId); }
  catch (err) { toast("Delete failed: " + err.message); return; }
  render(); closeDrawer(); toast("Participant deleted.");
}

// ---------- Import / export ----------
function download(filename, text, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}
const csvCell = (v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
function exportCsv() {
  const cols = ["id", "fullname", "email", "whatsapp", "location", "track", "cohort", "status", "attendanceCount", "assignmentsCount", "attendance", "assignments", "skills", "readiness", "notes", "createdAt", "source"];
  const rows = [cols.join(",")].concat(DATA.map((p) => [
    p.id, p.fullname, p.email, p.whatsapp, p.location, p.track, p.cohort, p.status,
    count(p.attendance), count(p.assignments),
    p.attendance.map((b) => (b ? 1 : 0)).join(" "), p.assignments.map((b) => (b ? 1 : 0)).join(" "),
    (p.skills || []).join("; "), p.readiness, p.notes, p.createdAt, p.source,
  ].map(csvCell).join(",")));
  download(`ow-participants-${new Date().toISOString().slice(0, 10)}.csv`, rows.join("\n"), "text/csv");
}
function exportJson() {
  download(`ow-participants-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(DATA, null, 2), "application/json");
}

function parseCsv(text) {
  const rows = []; let row = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false; else cur += c;
    } else {
      if (c === '"') q = true;
      else if (c === ",") { row.push(cur); cur = ""; }
      else if (c === "\n" || c === "\r") { if (cur !== "" || row.length) { row.push(cur); rows.push(row); row = []; cur = ""; } }
      else cur += c;
    }
  }
  if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
  return rows;
}
function fromCsv(text) {
  const rows = parseCsv(text).filter((r) => r.length > 1);
  if (!rows.length) return [];
  const head = rows.shift().map((h) => h.trim());
  const idx = (name) => head.indexOf(name);
  const parseWeeks = (s) => String(s || "").trim().split(/[\s,]+/).map((x) => x === "1" || x.toLowerCase() === "true").slice(0, WEEKS);
  return rows.map((r) => normalise({
    id: r[idx("id")] || undefined,
    fullname: r[idx("fullname")], email: r[idx("email")], whatsapp: r[idx("whatsapp")],
    location: r[idx("location")], track: r[idx("track")], cohort: r[idx("cohort")], status: r[idx("status")],
    attendance: idx("attendance") >= 0 ? parseWeeks(r[idx("attendance")]) : undefined,
    assignments: idx("assignments") >= 0 ? parseWeeks(r[idx("assignments")]) : undefined,
    skills: idx("skills") >= 0 ? String(r[idx("skills")] || "").split(/[;,]/).map((s) => s.trim()).filter(Boolean) : [],
    readiness: r[idx("readiness")], notes: r[idx("notes")], createdAt: r[idx("createdAt")], source: r[idx("source")] || "import",
  }));
}
async function mergeIn(list) {
  let added = 0, updated = 0;
  for (const p of list) {
    let i = DATA.findIndex((x) => x.id === p.id);
    if (i < 0 && p.email) i = DATA.findIndex((x) => (x.email || "").toLowerCase() === p.email.toLowerCase());
    const rec = i >= 0 ? Object.assign({}, DATA[i], p, { id: DATA[i].id }) : p;
    try { await persistUpsert(rec); if (i >= 0) updated++; else added++; }
    catch (e) { console.warn("merge row failed", e); }
  }
  render();
  toast(`Imported: ${added} added, ${updated} updated.`);
}
function handleFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    const text = String(reader.result || "");
    try {
      const list = file.name.toLowerCase().endsWith(".json") ? JSON.parse(text).map(normalise) : fromCsv(text);
      if (!list.length) { toast("No rows found in that file."); return; }
      mergeIn(list);
    } catch (err) { toast("Could not read that file."); }
  };
  reader.readAsText(file);
}

// ---------- Toast ----------
let toastTimer;
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), 2600);
}

// ---------- Boot ----------
async function boot() {
  if (dbReady()) {
    try { DATA = (await OWDB.listParticipants()).map(dbToLocal); }
    catch (e) { toast("Could not load from database: " + e.message); DATA = []; }
  } else {
    DATA = load();
  }
  render();
  $("#addBtnTop").addEventListener("click", () => openDrawer(null));
  $("#search").addEventListener("input", renderTable);
  ["#filterCohort", "#filterStatus", "#filterReadiness"].forEach((s) => $(s).addEventListener("change", renderTable));
  $("#importAppsBtn").addEventListener("click", importApplications);
  $("#exportCsvBtn").addEventListener("click", exportCsv);
  $("#exportJsonBtn").addEventListener("click", exportJson);
  $("#importCsvBtn").addEventListener("click", () => $("#csvFile").click());
  $("#csvFile").addEventListener("change", (e) => { if (e.target.files[0]) handleFile(e.target.files[0]); e.target.value = ""; });
  $("#pForm").addEventListener("submit", saveFromForm);
  $("#cancelBtn").addEventListener("click", closeDrawer);
  $("#drawerClose").addEventListener("click", closeDrawer);
  $("#drawerScrim").addEventListener("click", closeDrawer);
  $("#deleteBtn").addEventListener("click", deleteCurrent);
  $$("#readinessPick .rp:not(.rp--suggest)").forEach((b) => b.addEventListener("click", () => setReadiness(b.dataset.val)));
  $("#suggestReadiness").addEventListener("click", () => {
    const tmp = { attendance: readToggles("#attendanceRow"), assignments: readToggles("#assignmentsRow") };
    setReadiness(suggestReadiness(tmp));
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#drawer").hidden) closeDrawer(); });

  // Mobile nav toggle
  const nav = $(".nav"), toggle = $(".nav__toggle");
  if (toggle) toggle.addEventListener("click", () => { const o = nav.classList.toggle("open"); toggle.setAttribute("aria-expanded", String(o)); });
}

// Gate: Supabase login when configured, otherwise the optional soft code.
(async function gate() {
  const g = $("#adminGate");
  const openUp = () => { g.hidden = true; document.body.style.overflow = ""; };

  if (dbReady()) {
    const emailWrap = $("#adminEmailWrap");
    if (emailWrap) emailWrap.hidden = false;
    if (await OWDB.currentUser()) { boot(); return; }
    g.hidden = false; document.body.style.overflow = "hidden";
    $("#adminGateForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      $("#adminGateErr").hidden = true;
      try { await OWDB.signIn($("#adminEmail").value.trim(), $("#adminGateInput").value); openUp(); boot(); }
      catch (err) { $("#adminGateErr").textContent = "Login failed, check your email and password."; $("#adminGateErr").hidden = false; }
    });
    return;
  }

  if (!ADMIN_CODE || sessionStorage.getItem("ow_admin_unlocked") === "1") { boot(); return; }
  g.hidden = false; document.body.style.overflow = "hidden";
  $("#adminGateForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if ($("#adminGateInput").value.trim() === ADMIN_CODE) {
      sessionStorage.setItem("ow_admin_unlocked", "1"); openUp(); boot();
    } else { $("#adminGateErr").textContent = "That code isn't right."; $("#adminGateErr").hidden = false; }
  });
})();

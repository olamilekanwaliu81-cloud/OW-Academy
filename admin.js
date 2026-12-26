// ===== OW Digital Publishing Academy, Participant Management =====
//
// ============================ CONFIG ============================
// Optional admin code. If set (e.g. "OWADMIN2026"), you must enter it to open this page.
// Convenience gate only, NOT real security. Participant data lives in THIS browser's
// localStorage, it never leaves your machine. Export regularly to back it up.
const ADMIN_CODE = "";
const WEEKS = 8;
// Your public Learning Hub link, sent to approved participants on WhatsApp.
// Leave blank to use this site's own /hub automatically (recommended once deployed).
const HUB_URL = "";
// ===============================================================

const KEY = "ow_academy_participants";
const APP_KEY = "ow_academy_applications"; // written by register.js
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const uid = () => "p_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

let DATA = load();
let APPS = [];  // pending applications (new submissions awaiting approval)
let PROFILES = {};  // what participants filled in themselves, by email address
let PHOTOS = {};    // picture addresses, by storage path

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

// ---------- Participant profiles (filled in by participants in the Hub) ----------
const profileFor = (p) => PROFILES[String((p && p.email) || "").trim().toLowerCase()];
const livesIn = (pr) => [pr.city, pr.state].filter(Boolean).join(", ");
function placeLine(p) {
  const pr = profileFor(p);
  if (!pr) return "";
  return [pr.hometown && `From ${pr.hometown}.`, livesIn(pr) && `Lives in ${livesIn(pr)}.`].filter(Boolean).join(" ");
}
function avatar(p, size) {
  const pr = profileFor(p);
  const url = pr && PHOTOS[pr.photo_path];
  if (url) return `<span class="avatar ${size}" style="background-image:url('${esc(url)}')" aria-hidden="true"></span>`;
  return `<span class="avatar ${size}" aria-hidden="true">${esc(String(p.fullname || "?").trim().charAt(0).toUpperCase() || "?")}</span>`;
}
async function loadProfiles() {
  try {
    const list = await OWDB.listProfiles();
    PROFILES = Object.fromEntries(list.map((pr) => [String(pr.email || "").toLowerCase(), pr]));
    PHOTOS = await OWDB.photoUrls(list.map((pr) => pr.photo_path));
  } catch (e) { console.warn("Profiles could not be loaded", e); toast("Could not load participant profiles: " + e.message); }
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

// ---------- WhatsApp + Learning Hub link ----------
const hubUrl = () => (HUB_URL || (location.origin + "/hub"));
function waNumber(raw) {
  let d = String(raw || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("234")) return d;      // already international
  if (d.startsWith("0")) return "234" + d.slice(1); // Nigerian local 0803... -> 234803...
  if (d.length === 10) return "234" + d;  // bare 10-digit -> add country code
  return d;
}
function waApproveLink(p) {
  const n = waNumber(p && p.whatsapp);
  if (!n) return "";
  const first = String((p && p.fullname) || "there").trim().split(/\s+/)[0] || "there";
  const text =
    `Hi ${first}, great news — you've been accepted into the OW Digital Publishing Academy!\n\n` +
    `Create your account with the email you applied with, then open your Learning Hub (schedule, live sessions & lesson materials):\n${new URL("/hub-login#signup", hubUrl()).href}\n\n` +
    `Join in and we'll share your cohort start date shortly.\n— OW Publishing House`;
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}
function openWa(p) { const l = waApproveLink(p); if (l) window.open(l, "_blank", "noopener"); else toast("Add a WhatsApp number to message them."); }

// ---------- New submissions (applications awaiting approval) ----------
function pendingApps() {
  const emails = new Set(DATA.map((p) => (p.email || "").toLowerCase()).filter(Boolean));
  return APPS.filter((a) => { const e = (a.email || "").toLowerCase(); return !(e && emails.has(e)); });
}
function appWhen(a) {
  const t = a.created_at || a.submittedAt;
  if (!t) return "";
  try { return new Date(t).toLocaleDateString(); } catch (e) { return ""; }
}
function renderSubmissions() {
  const wrap = $("#submissionsWrap");
  if (!wrap) return;
  const list = pendingApps();
  const badge = $("#subBadge");
  badge.hidden = !list.length; badge.textContent = list.length;
  $("#subEmpty").hidden = !!list.length;
  wrap.hidden = !list.length;
  if (!list.length) { $("#subList").innerHTML = ""; return; }
  $("#subCount").textContent = `${list.length} awaiting approval`;
  $("#subList").innerHTML = list.map((a, i) => {
    const wa = waNumber(a.whatsapp);
    return `<div class="subcard">
      <div class="subcard__main">
        <div class="subcard__name">${esc(a.fullname) || "<em>Unnamed</em>"}</div>
        <div class="subcard__meta">${esc(a.email || "")}${a.whatsapp ? " · " + esc(a.whatsapp) : ""}${a.location ? " · " + esc(a.location) : ""}</div>
        ${placeLine(a) ? `<div class="subcard__meta">${esc(placeLine(a))}</div>` : ""}
        <div class="subcard__tags">${a.track ? `<span class="subtag">${esc(a.track)}</span>` : ""}${a.status ? `<span class="subtag">${esc(a.status)}</span>` : ""}${appWhen(a) ? `<span class="subtag subtag--muted">${appWhen(a)}</span>` : ""}</div>
        ${a.motivation ? `<div class="subcard__why">${esc(a.motivation)}</div>` : ""}
      </div>
      <div class="subcard__actions">
        <button class="btn btn--gold btn--sm approveApp" data-i="${i}">Approve</button>
        ${wa ? `<button class="btn btn--ghost-dark btn--sm waApp" data-i="${i}">WhatsApp</button>` : ""}
        <button class="btn btn--ghost-dark btn--sm dismissApp" data-i="${i}">Dismiss</button>
      </div>
    </div>`;
  }).join("");
  const host = $("#subList");
  $$(".approveApp", host).forEach((b) => b.addEventListener("click", () => approveApp(list[+b.dataset.i])));
  $$(".waApp", host).forEach((b) => b.addEventListener("click", () => openWa(list[+b.dataset.i])));
  $$(".dismissApp", host).forEach((b) => b.addEventListener("click", () => dismissApp(list[+b.dataset.i])));
}
function persistAppsLocal() { if (!dbReady()) { try { localStorage.setItem(APP_KEY, JSON.stringify(APPS)); } catch (e) {} } }
// Say whether the acceptance email went out, so a failure is never silent.
async function sendApprovalEmail(p) {
  if (!(dbReady() && p.email && OWDB.sendMail)) return;
  try {
    await OWDB.sendMail({ kind: "approved", to: p.email, name: p.fullname, hubUrl: hubUrl() });
    toast("Approval email sent to " + p.email);
  } catch (e) {
    console.warn("Approval email failed", e);
    toast("Approved, but the email to " + p.email + " did not send.");
  }
}
// ---------- Sending the approval email again ----------
const APPROVED = ["Enrolled", "Active", "Completed"];
const canEmail = (p) => !!(dbReady() && OWDB.sendMail && p && (p.email || "").trim() && APPROVED.includes(p.status));
const approvalMail = (p) => OWDB.sendMail({ kind: "approved", to: p.email.trim(), name: p.fullname, hubUrl: hubUrl() });

async function resendApproval() {
  const p = DATA.find((x) => x.id === editingId);
  if (!canEmail(p)) return;
  const btn = $("#emailBtn");
  btn.disabled = true;
  try { await approvalMail(p); toast("Approval email sent to " + p.email); }
  catch (e) { console.warn("Approval email failed", e); toast("The email to " + p.email + " did not send."); }
  btn.disabled = false;
}

async function emailAllApproved() {
  const seen = new Set();
  const list = DATA.filter((p) => {
    const email = (p.email || "").trim().toLowerCase();
    if (!canEmail(p) || seen.has(email)) return false;
    seen.add(email);
    return true;
  });
  if (!list.length) { toast("No approved participant has an email address."); return; }
  const names = list.slice(0, 15).map((p) => `${p.fullname || "Unnamed"} (${p.email})`).join("\n");
  const more = list.length > 15 ? `\n...and ${list.length - 15} more` : "";
  if (!confirm(`Send the approval email to ${list.length} approved participant(s)?\n\n${names}${more}`)) return;
  const btn = $("#emailAllBtn"), label = btn.textContent, failed = [];
  btn.disabled = true;
  for (let i = 0; i < list.length; i++) {
    btn.textContent = `Sending ${i + 1} of ${list.length}...`;
    try { await approvalMail(list[i]); }
    catch (e) { console.warn("Approval email failed", e); failed.push(list[i].email); }
    // The email service limits how fast messages can be sent.
    if (i < list.length - 1) await new Promise((done) => setTimeout(done, 700));
  }
  btn.disabled = false;
  btn.textContent = label;
  if (failed.length) alert(`Sent ${list.length - failed.length} of ${list.length}. These did not send:\n${failed.join("\n")}`);
  else toast(`Approval email sent to ${list.length} participant(s).`);
}

async function approveApp(a) {
  if (!a) return;
  const rec = normalise({
    fullname: a.fullname, email: a.email, whatsapp: a.whatsapp, location: a.location,
    track: a.track, status: "Enrolled",
    notes: a.motivation ? ("Applied: " + a.motivation) : "",
    createdAt: a.created_at || a.submittedAt, source: "registration",
  });
  try { await persistUpsert(rec); }
  catch (e) { toast("Approve failed: " + e.message); return; }
  try { if (dbReady() && a.id) await OWDB.deleteApplication(a.id); } catch (e) { /* non-fatal */ }
  APPS = APPS.filter((x) => x !== a);
  persistAppsLocal();
  render();
  toast(((rec.fullname || "Participant").split(" ")[0]) + " approved & enrolled.");
  await sendApprovalEmail(rec);
  if (waApproveLink(a)) openWa(a); // no number: leave the email message on screen
}
async function dismissApp(a) {
  if (!a) return;
  if (!confirm(`Remove ${a.fullname || "this submission"} from the list? This does not notify them.`)) return;
  try { if (dbReady() && a.id) await OWDB.deleteApplication(a.id); }
  catch (e) { toast("Could not remove: " + e.message); return; }
  APPS = APPS.filter((x) => x !== a);
  persistAppsLocal();
  render();
  toast("Submission removed.");
}
async function approveParticipant(id) {
  const p = DATA.find((x) => x.id === id);
  if (!p) return;
  p.status = "Enrolled";
  try { await persistUpsert(p); }
  catch (e) { toast("Approve failed: " + e.message); return; }
  render();
  toast(((p.fullname || "Participant").split(" ")[0]) + " enrolled.");
  await sendApprovalEmail(p);
  if (waApproveLink(p)) openWa(p); // no number: leave the email message on screen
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
    { n: pendingApps().length, l: "Waiting for approval" },
    { n: total, l: "Participants" },
    { n: active, l: "Enrolled or active" },
    { n: ready, l: "Ready for projects" },
    { n: avgAtt + "%", l: "Avg attendance" },
  ];
  $("#stats").innerHTML = tiles.map((t) => `<div class="stat"><span class="stat__n">${t.n}</span><span class="stat__l">${t.l}</span></div>`).join("");
}

// ---------- Dashboard ----------
function renderDashboard() {
  const perWeek = Array.from({ length: WEEKS }, (_, i) => DATA.filter((p) => p.attendance[i]).length);
  const top = Math.max(1, ...perWeek);
  $("#chartAttendance").innerHTML = perWeek.some(Boolean)
    ? `<div class="cols" role="img" aria-label="Participants present each week: ${perWeek.map((n, i) => `week ${i + 1}, ${n}`).join("; ")}">
        ${perWeek.map((n, i) => `<div class="cols__col" title="Week ${i + 1}: ${n} present">
          <span class="cols__val">${n}</span><span class="cols__bar" style="height:${(n / top) * 80}%"></span></div>`).join("")}
       </div>
       <div class="cols__x" aria-hidden="true">${perWeek.map((_, i) => `<span>Wk ${i + 1}</span>`).join("")}</div>`
    : `<p class="empty">No attendance marked yet. Open a participant and tick the weeks they attended.</p>`;

  const byTrack = {};
  DATA.forEach((p) => { const k = p.track || "No track chosen"; byTrack[k] = (byTrack[k] || 0) + 1; });
  const tracks = Object.entries(byTrack).sort((a, b) => b[1] - a[1]);
  const most = tracks.length ? tracks[0][1] : 1;
  $("#chartTrack").innerHTML = tracks.length
    ? tracks.map(([k, n]) => `<div class="hbar" title="${esc(k)}: ${n}">
        <span>${esc(k)}</span><span class="hbar__track"><span class="hbar__fill" style="width:${(n / most) * 100}%"></span></span><span class="hbar__val">${n}</span></div>`).join("")
    : `<p class="empty">No participants yet. Approve an application to add the first one.</p>`;

  // Home towns as typed, counted by the part before the first comma.
  const towns = {};
  let filled = 0;
  DATA.forEach((p) => {
    const town = String((profileFor(p) || {}).hometown || "").split(",")[0].trim();
    if (!town) return;
    filled++;
    const key = town.toLowerCase();
    towns[key] = towns[key] || { name: town, n: 0 };
    towns[key].n++;
  });
  const places = Object.values(towns).sort((a, b) => b.n - a.n);
  $("#fromNote").textContent = filled ? `${filled} of ${DATA.length} have said` : "";
  $("#chartFrom").innerHTML = places.length
    ? places.slice(0, 8).map((t) => `<div class="hbar" title="${esc(t.name)}: ${t.n}">
        <span>${esc(t.name)}</span><span class="hbar__track"><span class="hbar__fill" style="width:${(t.n / places[0].n) * 100}%"></span></span><span class="hbar__val">${t.n}</span></div>`).join("")
    : `<p class="empty">Nothing yet. It appears once participants fill in their profile.</p>`;

  const pending = pendingApps();
  $("#recentSubs").innerHTML = pending.length
    ? pending.slice(0, 6).map((a) => `<a class="row" href="#submissions">
        <span class="row__no">${esc((a.fullname || "?").trim().charAt(0).toUpperCase() || "?")}</span>
        <span class="row__body"><span class="row__title">${esc(a.fullname || "Unnamed")}</span><span class="row__sub">${esc([a.track, appWhen(a)].filter(Boolean).join(", "))}</span></span></a>`).join("")
    : `<p class="empty">Nothing waiting.</p>`;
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
    if (q && !(`${p.fullname} ${p.email} ${p.whatsapp} ${placeLine(p)}`.toLowerCase().includes(q))) return false;
    return true;
  });
}

function renderTable() {
  const rows = filtered();
  const tbody = $("#ptbody");
  tbody.innerHTML = rows.map((p) => `
    <tr data-id="${p.id}">
      <td>
        <div class="pcell">${avatar(p, "avatar--sm")}<div>
          <div class="pname">${esc(p.fullname) || "<em>Unnamed</em>"}</div>
          <div class="pmeta">${esc(p.email || p.whatsapp || "")}</div>
          ${placeLine(p) ? `<div class="pmeta">${esc(placeLine(p))}</div>` : ""}
        </div></div>
      </td>
      <td>${p.cohort ? esc(p.cohort) : '<span class="pmeta">-</span>'}</td>
      <td><span class="pill pill--${statusClass(p.status)}">${esc(p.status)}</span></td>
      <td><div class="bar"><span style="width:${(count(p.attendance) / WEEKS) * 100}%"></span></div><small>${count(p.attendance)}/${WEEKS}</small></td>
      <td><div class="bar"><span style="width:${(count(p.assignments) / WEEKS) * 100}%"></span></div><small>${count(p.assignments)}/${WEEKS}</small></td>
      <td><span class="pill pill--${readinessClass(p.readiness)}">${esc(p.readiness)}</span></td>
      <td class="rowactions">
        ${p.status === "Applied" ? `<button class="btn btn--gold btn--xs approveRow">Approve</button>` : ``}
        ${waNumber(p.whatsapp) ? `<button class="btn btn--ghost-dark btn--xs waRow" title="Message on WhatsApp">WhatsApp</button>` : ``}
        <button class="btn btn--ghost-dark btn--xs editRow">Edit</button>
      </td>
    </tr>`).join("");
  $$(".editRow", tbody).forEach((b) => b.addEventListener("click", (e) => openDrawer(e.target.closest("tr").dataset.id)));
  $$(".approveRow", tbody).forEach((b) => b.addEventListener("click", (e) => approveParticipant(e.target.closest("tr").dataset.id)));
  $$(".waRow", tbody).forEach((b) => b.addEventListener("click", (e) => openWa(DATA.find((x) => x.id === e.target.closest("tr").dataset.id))));
  $("#emptyState").hidden = DATA.length !== 0;
  $("#ptable").hidden = DATA.length === 0;
  $("#countNote").textContent = DATA.length ? `Showing ${rows.length} of ${DATA.length} participant(s).` : "";
}

// ---------- Top bar: search and notifications ----------
function renderQuickSearch() {
  const q = $("#quickSearch").value.trim().toLowerCase();
  const host = $("#quickResults");
  if (!q) { host.innerHTML = '<p class="drop__empty">Type to find a participant or applicant.</p>'; return; }
  const match = (p) => `${p.fullname} ${p.email} ${p.whatsapp} ${placeLine(p)}`.toLowerCase().includes(q);
  const people = DATA.filter(match).slice(0, 6);
  const waiting = pendingApps().filter(match).slice(0, 4);
  host.innerHTML = people.map((p) => `<button type="button" data-open="${esc(p.id)}">${esc(p.fullname || "Unnamed")}<small>${esc(p.status)}. ${esc(p.email || p.whatsapp || "")}</small></button>`).join("")
    + waiting.map((a) => `<a href="#submissions">${esc(a.fullname || "Unnamed")}<small>Waiting for approval</small></a>`).join("")
    || '<p class="drop__empty">Nobody matches that.</p>';
}
function renderNotices() {
  const pending = pendingApps();
  $("#bellDot").hidden = !pending.length;
  $("#notices").innerHTML = pending.length
    ? pending.slice(0, 6).map((a) => `<a href="#submissions">${esc(a.fullname || "Unnamed")}<small>Applied ${esc(appWhen(a))}, waiting for approval</small></a>`).join("")
    : '<p class="drop__empty">Nothing waiting.</p>';
}

function render() { renderStats(); renderFilters(); renderTable(); renderSubmissions(); renderDashboard(); renderNotices(); renderQuickSearch(); }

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
  showProfile(id ? p : null);
  $("#deleteBtn").style.visibility = id ? "visible" : "hidden";
  $("#emailBtn").hidden = !(id && canEmail(p));
  $("#drawer").hidden = false;
  document.body.style.overflow = "hidden";
  setTimeout(() => f.fullname.focus(), 50);
}
// What the participant filled in about themselves. Read only here.
function showProfile(p) {
  const box = $("#pFile");
  box.hidden = !(p && dbReady());
  if (box.hidden) return;
  const pr = profileFor(p);
  if (!pr) { box.innerHTML = '<span class="soft">No profile yet. It shows here after they sign up in the Learning Hub.</span>'; return; }
  const rows = [["From", pr.hometown], ["Lives in", livesIn(pr)], ["Address", pr.address], ["WhatsApp", pr.whatsapp]];
  box.innerHTML = avatar(p, "") + `<dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v || "Not filled in")}</dd>`).join("")}</dl>`;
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
  const cols = ["id", "fullname", "email", "whatsapp", "location", "track", "cohort", "status", "attendanceCount", "assignmentsCount", "attendance", "assignments", "skills", "readiness", "notes", "createdAt", "source", "from", "city", "state", "address", "hasAccount"];
  const rows = [cols.join(",")].concat(DATA.map((p) => [
    p.id, p.fullname, p.email, p.whatsapp, p.location, p.track, p.cohort, p.status,
    count(p.attendance), count(p.assignments),
    p.attendance.map((b) => (b ? 1 : 0)).join(" "), p.assignments.map((b) => (b ? 1 : 0)).join(" "),
    (p.skills || []).join("; "), p.readiness, p.notes, p.createdAt, p.source,
    ...((pr) => [pr.hometown, pr.city, pr.state, pr.address, profileFor(p) ? "yes" : "no"])(profileFor(p) || {}),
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
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), Math.max(2600, msg.length * 80));
}

// ---------- Boot ----------
async function boot() {
  if (dbReady()) {
    try { DATA = (await OWDB.listParticipants()).map(dbToLocal); }
    catch (e) { toast("Could not load from database: " + e.message); DATA = []; }
    try { APPS = await OWDB.listApplications(); } catch (e) { APPS = []; }
    await loadProfiles();
    // In live mode submissions appear automatically — hide the manual import button.
    const imp = $("#importAppsBtn"); if (imp) imp.hidden = true;
  } else {
    DATA = load();
    try { APPS = JSON.parse(localStorage.getItem(APP_KEY) || "[]"); } catch (e) { APPS = []; }
  }
  render();
  $("#addBtnTop").addEventListener("click", () => openDrawer(null));
  if (dbReady()) {
    const user = await OWDB.sessionUser();
    const email = (user && user.email) || "";
    $("#adminWho").textContent = email;
    $("#adminAvatar").textContent = (email.charAt(0) || "A").toUpperCase();
    $("#accountDrop").hidden = false;
    $("#logoutBtn").addEventListener("click", async () => { await OWDB.signOut(); location.reload(); });
  }
  $("#quickSearch").addEventListener("input", renderQuickSearch);
  $("#quickResults").addEventListener("click", (e) => {
    const b = e.target.closest("[data-open]");
    if (b) openDrawer(b.dataset.open);
  });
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
  $("#emailBtn").addEventListener("click", resendApproval);
  $("#emailAllBtn").addEventListener("click", emailAllApproved);
  $$("#readinessPick .rp:not(.rp--suggest)").forEach((b) => b.addEventListener("click", () => setReadiness(b.dataset.val)));
  $("#suggestReadiness").addEventListener("click", () => {
    const tmp = { attendance: readToggles("#attendanceRow"), assignments: readToggles("#assignmentsRow") };
    setReadiness(suggestReadiness(tmp));
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#drawer").hidden) closeDrawer(); });
}

// ---------- Previews: other pages shown inside the dashboard ----------
const PREVIEWS = {
  content: { url: "/content?embed=1", title: "Course content", hint: "Add each week's class link, video, resources and assignment link. The Learning Hub updates as soon as you save.", bare: true },
  hub: { url: "/hub", title: "Learning Hub", hint: "This is what participants see. Anyone with its address can open it, but the admin needs your login." },
  ops: { url: "/ops", title: "Operations", hint: "Your operating guide for running the academy. Anyone with its address can open it." },
  site: { url: "/", title: "Main website", hint: "Your public website. Its forms are live, so sending one creates a real application." },
};
let previewKey = "", previewDevice = "computer", previewNext = "";

function openPreview(key) {
  previewKey = key;
  const frame = document.createElement("iframe");
  frame.title = PREVIEWS[key].title + " preview";
  frame.src = previewNext || PREVIEWS[key].url;
  previewNext = "";
  // The message sits behind the frame, which stays see-through until the page paints.
  const note = document.createElement("p");
  note.className = "soft";
  note.setAttribute("role", "status");
  note.textContent = `Loading ${PREVIEWS[key].title}…`;
  note.style.cssText = "position:absolute;inset:0;display:grid;place-items:center;margin:0";
  frame.style.background = "transparent";
  frame.addEventListener("load", () => { note.remove(); keepInside(frame); });
  $("#previewStage").replaceChildren(note, frame);
  $("#previewHint").textContent = PREVIEWS[key].hint;
  $(".seg").hidden = !!PREVIEWS[key].bare; // a page you work in has no phone preview
  fitPreview();
}
function closePreview() {
  previewKey = "";
  $("#previewStage").replaceChildren(); // also stops any video that was playing
}
// Links inside a preview open in the dashboard. Links to other websites open in a new tab.
function keepInside(frame) {
  const doc = frame.contentDocument;
  if (!doc) return;
  doc.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a) return;
    const url = new URL(a.href, doc.baseURI);
    if (!/^https?:$/.test(url.protocol)) return;
    if (url.origin !== location.origin) { a.target = "_blank"; a.rel = "noopener"; return; }
    const path = url.pathname.replace(/\.html$/, "").replace(/\/index$/, "/");
    if (path === "/admin") { e.preventDefault(); location.hash = url.hash.slice(1) || "home"; return; }
    if (path === "/content") { e.preventDefault(); location.hash = "content"; return; }
    const key = path === "/hub" || path === "/hub-login" ? "hub" : path === "/ops" ? "ops" : "site";
    if (key !== previewKey) { e.preventDefault(); previewNext = path + url.hash; location.hash = key; }
  });
}
// "Computer" draws the page at a full desktop width and scales it to fit.
function fitPreview() {
  const stage = $("#previewStage");
  const frame = stage.querySelector("iframe");
  if (!frame) return;
  const bare = !!(PREVIEWS[previewKey] || {}).bare;
  const phone = !bare && previewDevice === "phone" && window.innerWidth > 600;
  stage.classList.toggle("is-phone", phone);
  const room = stage.clientWidth;
  let height = Math.max(420, window.innerHeight - (stage.getBoundingClientRect().top + window.scrollY) - 20);
  let width, scale = 1, left = 0;
  if (phone) {
    width = Math.min(390, room);
    left = (room - width) / 2;
    height = Math.min(height, 844);
  } else {
    width = !bare && window.innerWidth > 860 ? Math.max(room, 1180) : room;
    scale = room / width;
  }
  stage.style.height = height + "px";
  stage.classList.toggle("is-bare", bare);
  Object.assign(frame.style, {
    width: width + "px", height: (height - 2) / scale + "px", left: left + "px",
    transform: scale < 1 ? `scale(${scale})` : "",
  });
}
$$(".seg button").forEach((b) => b.addEventListener("click", () => {
  previewDevice = b.dataset.device;
  $$(".seg button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  fitPreview();
}));
$("#previewReload").addEventListener("click", () => openPreview(previewKey));
window.addEventListener("resize", fitPreview);

OWApp.router({
  fallback: "home",
  resolve: (hash) => {
    if (PREVIEWS[hash]) return { view: "preview", nav: hash, title: PREVIEWS[hash].title };
    return hash === "preview" ? { view: "home" } : null;
  },
  onShow: (r) => {
    const preview = r.view === "preview";
    $(".content").classList.toggle("is-preview", preview);
    $("#addBtnTop").hidden = preview;
    preview ? openPreview(r.nav) : closePreview();
  },
});

// Gate: Supabase login when configured, otherwise the optional soft code.
(async function gate() {
  const g = $("#adminGate");
  const openUp = () => { g.hidden = true; document.body.style.overflow = ""; };

  if (dbReady()) {
    const emailWrap = $("#adminEmailWrap");
    if (emailWrap) emailWrap.hidden = false;
    const refuse = (message) => {
      g.hidden = false; document.body.style.overflow = "hidden";
      $("#adminGateErr").textContent = message; $("#adminGateErr").hidden = false;
    };
    $("#adminGateInput").placeholder = "Password";
    $("#adminGateForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      $("#adminGateErr").hidden = true;
      try { await OWDB.signIn($("#adminEmail").value.trim(), $("#adminGateInput").value); }
      catch (err) { refuse("Login failed, check your email and password."); return; }
      const problem = await OWDB.adminProblem();
      if (problem) { refuse(problem); return; }
      openUp(); boot();
    });
    if (!(await OWDB.currentUser())) { g.hidden = false; document.body.style.overflow = "hidden"; return; }
    const problem = await OWDB.adminProblem();
    if (problem) refuse(problem); else boot();
    return;
  }

  // A database is set up but its library did not load: do not open without a login.
  if (window.OW_SUPABASE && window.OW_SUPABASE.url) {
    g.hidden = false; document.body.style.overflow = "hidden";
    $("#adminGateErr").textContent = "Could not connect. Check your network and reload this page.";
    $("#adminGateErr").hidden = false;
    $("#adminGateForm").addEventListener("submit", (e) => { e.preventDefault(); location.reload(); });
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

// ---------- Show / hide password toggle on the login gate ----------
(function () {
  const input = document.getElementById("adminGateInput");
  const btn = document.getElementById("pwToggle");
  if (!input || !btn) return;
  btn.addEventListener("click", () => {
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    btn.textContent = show ? "Hide" : "Show";
    btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
    btn.setAttribute("aria-pressed", String(show));
    input.focus();
  });
})();

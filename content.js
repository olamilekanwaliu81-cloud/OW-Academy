// ===== OW Academy, Content CMS editor =====
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

let toastTimer;
function toast(m) { const t = $("#toast"); t.textContent = m; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), 2600); }

const WEEK_FIELDS = [
  ["module", "Module"], ["assignment", "Assignment"],
  ["meet_url", "Live Zoom / Meet link"], ["recording_url", "Video / recording link"],
  ["resources_url", "Resources / slides link"], ["submit_url", "Assignment submission link"],
];

// Class times are entered and shown in Nigeria time (UTC+1 all year).
const toInput = (iso) => (iso ? new Date(Date.parse(iso) + 3600000).toISOString().slice(0, 16) : "");
const fromInput = (v) => (v ? new Date(v + ":00+01:00").toISOString() : null);
const dayText = (iso) => new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", weekday: "long", day: "numeric", month: "long" }).format(new Date(iso));
const timeText = (iso) => new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Lagos", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
let WEEKS_LOADED = [];

// The date column exists only after class-reminders.sql has been run.
function dateField(w) {
  if (w.starts_at === undefined) return '<p class="soft cms-span2">To set class dates and send reminders, run class-reminders.sql in Supabase first.</p>';
  return `<label class="cms-span2">Class date and time (Nigeria time)
            <input type="datetime-local" data-when value="${toInput(w.starts_at)}" />
          </label>`;
}

function renderWeeks(weeks) {
  WEEKS_LOADED = weeks;
  const host = $("#weeksEditor");
  host.innerHTML = weeks.map((w) => `
    <div class="cms-week" data-week="${w.week}">
      <div class="cms-week__head"><span class="cms-week__badge">Week ${String(w.week).padStart(2, "0")}</span>
        <button type="button" class="btn btn--ghost-dark btn--xs saveWeekBtn">Save week</button></div>
      <div class="cms-week__grid">
        ${dateField(w)}
        ${WEEK_FIELDS.map(([k, label]) => `
          <label class="${(k === "module" || k === "assignment") ? "cms-span2" : ""}">${label}
            <input data-k="${k}" value="${esc(w[k] || "")}" placeholder="${k.endsWith("_url") ? "https://…" : ""}" />
          </label>`).join("")}
      </div>
    </div>`).join("");
  $$(".saveWeekBtn", host).forEach((b) => b.addEventListener("click", async (e) => {
    const card = e.target.closest(".cms-week");
    b.disabled = true;
    try {
      await saveWeekCard(card);
      toast(`Week ${card.dataset.week} saved.${await announce([card])}`);
    } catch (err) { toast("Save failed: " + err.message); }
    b.disabled = false;
  }));
}

function readWeekCard(card) {
  const w = { week: Number(card.dataset.week) };
  $$("input[data-k]", card).forEach((i) => (w[i.dataset.k] = i.value.trim()));
  const before = WEEKS_LOADED.find((x) => x.week === w.week) || {};
  const input = $("[data-when]", card);
  // The Hub shows the day and time as words, taken from the date.
  w.day = before.day || ""; w.time = before.time || "";
  if (input) {
    w.starts_at = fromInput(input.value);
    if (w.starts_at) { w.day = dayText(w.starts_at); w.time = timeText(w.starts_at); }
    else if (before.starts_at) { w.day = ""; w.time = ""; }
  }
  return w;
}
async function saveWeekCard(card) {
  const w = readWeekCard(card);
  await OWDB.saveWeek(w);
  Object.assign(WEEKS_LOADED.find((x) => x.week === w.week) || {}, w);
}
// After saving, send any new or changed class date straight away.
async function announce(cards) {
  const dates = cards.map((c) => $("[data-when]", c)).filter((i) => i && i.value).map((i) => Date.parse(fromInput(i.value)));
  if (!dates.length) return "";
  if (dates.every((t) => t <= Date.now())) return " That date has passed, so no emails.";
  try {
    const r = await OWDB.mail({ kind: "class_tick" });
    return r && r.sent ? ` ${r.sent} email${r.sent === 1 ? "" : "s"} sent.` : "";
  } catch (e) {
    console.warn("Class email failed", e);
    return " The class emails did not send yet; they will be retried.";
  }
}

async function loadEditor() {
  try {
    const [settings, weeks] = await Promise.all([OWDB.getSettings(), OWDB.getWeeks()]);
    $("#s_whatsapp_community").value = settings.whatsapp_community || "";
    $("#s_instructor_whatsapp").value = settings.instructor_whatsapp || "";
    $("#s_default_meeting_url").value = settings.default_meeting_url || "";
    renderWeeks(weeks);
  } catch (e) { toast("Could not load content: " + e.message); }
}

// Inside the admin dashboard the page comes without its own sidebar.
if (new URLSearchParams(location.search).has("embed")) document.body.classList.add("is-embedded");

async function showEditor() {
  const problem = await OWDB.adminProblem();
  if (problem) {
    showLogin();
    $("#loginErr").textContent = problem; $("#loginErr").hidden = false;
    return;
  }
  $("#loginCard").hidden = true;
  $("#notConfigured").hidden = true;
  $("#editor").hidden = false;
  $("#logoutBtn").hidden = false;
  loadEditor();
}
function showLogin() { $("#editor").hidden = true; $("#loginCard").hidden = false; }

async function boot() {
  if (!OWDB.ready) { $("#notConfigured").hidden = false; return; }

  // Settings save
  $("#saveSettings").addEventListener("click", async () => {
    try {
      await OWDB.saveSettings({
        whatsapp_community: $("#s_whatsapp_community").value.trim(),
        instructor_whatsapp: $("#s_instructor_whatsapp").value.trim(),
        default_meeting_url: $("#s_default_meeting_url").value.trim(),
      });
      toast("Settings saved.");
    } catch (e) { toast("Save failed: " + e.message); }
  });

  // Save all weeks
  $("#saveAllWeeks").addEventListener("click", async () => {
    const btn = $("#saveAllWeeks");
    btn.disabled = true;
    try {
      const cards = $$(".cms-week");
      for (const card of cards) await saveWeekCard(card);
      toast("All weeks saved." + (await announce(cards)));
    } catch (e) { toast("Save failed: " + e.message); }
    btn.disabled = false;
  });

  // Login
  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("#loginErr").hidden = true;
    try { await OWDB.signIn(e.target.email.value.trim(), e.target.password.value); showEditor(); }
    catch (err) { $("#loginErr").textContent = "Login failed: " + (err.message || "check your details"); $("#loginErr").hidden = false; }
  });
  $("#logoutBtn").addEventListener("click", async () => { await OWDB.signOut(); location.reload(); });

  // Already logged in?
  const user = await OWDB.currentUser();
  if (user) showEditor(); else showLogin();
}

boot();

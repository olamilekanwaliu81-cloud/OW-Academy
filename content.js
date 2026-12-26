// ===== OW Academy, Content CMS editor =====
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

let toastTimer;
function toast(m) { const t = $("#toast"); t.textContent = m; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), 2600); }

const WEEK_FIELDS = [
  ["module", "Module"], ["assignment", "Assignment"],
  ["day", "Day"], ["time", "Time"],
  ["meet_url", "Live Zoom / Meet link"], ["recording_url", "Video / recording link"],
  ["resources_url", "Resources / slides link"], ["submit_url", "Assignment submission link"],
];

function renderWeeks(weeks) {
  const host = $("#weeksEditor");
  host.innerHTML = weeks.map((w) => `
    <div class="cms-week" data-week="${w.week}">
      <div class="cms-week__head"><span class="cms-week__badge">Week ${String(w.week).padStart(2, "0")}</span>
        <button type="button" class="btn btn--ghost-dark btn--xs saveWeekBtn">Save week</button></div>
      <div class="cms-week__grid">
        ${WEEK_FIELDS.map(([k, label]) => `
          <label class="${(k === "module" || k === "assignment") ? "cms-span2" : ""}">${label}
            <input data-k="${k}" value="${esc(w[k] || "")}" placeholder="${k.endsWith("_url") ? "https://…" : ""}" />
          </label>`).join("")}
      </div>
    </div>`).join("");
  $$(".saveWeekBtn", host).forEach((b) => b.addEventListener("click", async (e) => {
    const card = e.target.closest(".cms-week");
    await saveWeekCard(card); toast(`Week ${card.dataset.week} saved.`);
  }));
}

function readWeekCard(card) {
  const w = { week: Number(card.dataset.week) };
  $$("input[data-k]", card).forEach((i) => (w[i.dataset.k] = i.value.trim()));
  return w;
}
async function saveWeekCard(card) { await OWDB.saveWeek(readWeekCard(card)); }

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
    try { for (const card of $$(".cms-week")) await saveWeekCard(card); toast("All weeks saved."); }
    catch (e) { toast("Save failed: " + e.message); }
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

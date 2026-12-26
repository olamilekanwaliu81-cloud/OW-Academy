// ===== OW Digital Publishing Academy, Learning Hub =====
//
// ============================ CONFIG ============================
// Fill these in to go live. Everything works with blanks (shows "coming soon").
const HUB = {
  // Your WhatsApp group/community invite link, e.g. "https://chat.whatsapp.com/XXXXXXXX"
  whatsappCommunity: "",
  // Instructor WhatsApp number, international format, digits only, e.g. "2348012345678"
  instructorWhatsApp: "",
  // Optional soft access code. If set (e.g. "OW2026"), learners must enter it to view the hub.
  // NOTE: this is a light gate for convenience, NOT real security. Real auth comes with the LMS.
  accessCode: "",
  // Default meeting link if a week doesn't have its own (e.g. a recurring Zoom room). Optional.
  defaultMeetingUrl: "",
};

// Per-week schedule & materials. Edit the links/times as each week approaches.
// Leave a field "" to show a "coming soon" / "TBA" state.
const WEEKS = [
  { week: 1, module: "Introduction to book publishing",        assignment: "Develop a book concept",             day: "", time: "", meetUrl: "", recordingUrl: "", resourcesUrl: "", submitUrl: "" },
  { week: 2, module: "AI-assisted writing & ghostwriting",     assignment: "Create a manuscript sample",          day: "", time: "", meetUrl: "", recordingUrl: "", resourcesUrl: "", submitUrl: "" },
  { week: 3, module: "Editing & proofreading",                 assignment: "Edit a sample manuscript",            day: "", time: "", meetUrl: "", recordingUrl: "", resourcesUrl: "", submitUrl: "" },
  { week: 4, module: "Book cover design",                      assignment: "Design a book cover",                 day: "", time: "", meetUrl: "", recordingUrl: "", resourcesUrl: "", submitUrl: "" },
  { week: 5, module: "Interior formatting",                    assignment: "Format sample book pages",            day: "", time: "", meetUrl: "", recordingUrl: "", resourcesUrl: "", submitUrl: "" },
  { week: 6, module: "ISBN & publishing requirements",         assignment: "Prepare a publishing checklist",      day: "", time: "", meetUrl: "", recordingUrl: "", resourcesUrl: "", submitUrl: "" },
  { week: 7, module: "KDP & IngramSpark",                      assignment: "Complete a publishing simulation",    day: "", time: "", meetUrl: "", recordingUrl: "", resourcesUrl: "", submitUrl: "" },
  { week: 8, module: "Marketing & client acquisition",         assignment: "Build a publishing service portfolio", day: "", time: "", meetUrl: "", recordingUrl: "", resourcesUrl: "", submitUrl: "" },
];
// ===============================================================

const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const pad = (n) => String(n).padStart(2, "0");

// ---- Wire the global links ----
function setLink(el, url) {
  if (!el) return;
  if (url) { el.href = url; el.classList.remove("is-disabled"); el.removeAttribute("aria-disabled"); el.hidden = false; }
  else { el.removeAttribute("href"); el.hidden = true; }
}
const instructorUrl = () => HUB.instructorWhatsApp
  ? `https://wa.me/${HUB.instructorWhatsApp}?text=${encodeURIComponent("Hi, I'm a learner in the OW Academy and I need help with ")}`
  : "";
function wireLinks() {
  ["#sideCommunity", "#topCommunity"].forEach((s) => setLink($(s), HUB.whatsappCommunity));
  setLink($("#helpInstructor"), instructorUrl());
  $(".side__help").hidden = !instructorUrl();
}

// ---- Progress (ticked by the learner, kept on this device) ----
const DONE_KEY = "ow_hub_done";
function readDone() {
  try { return new Set(JSON.parse(localStorage.getItem(DONE_KEY) || "[]")); } catch (e) { return new Set(); }
}
function writeDone(set) {
  try { localStorage.setItem(DONE_KEY, JSON.stringify([...set])); } catch (e) { console.warn("Progress could not be saved", e); }
}
let done = readDone();
const currentWeek = () => WEEKS.find((w) => !done.has(w.week)) || null;

const when = (w) => [w.day, w.time].filter(Boolean).join(", ") || "Time to be announced";
const meetLink = (w) => w.meetUrl || HUB.defaultMeetingUrl;
const external = (url, label, cls) => `<a class="btn ${cls} btn--sm" href="${esc(url)}" target="_blank" rel="noopener">${label}</a>`;
const stateTag = (w) => {
  if (done.has(w.week)) return '<span class="tag tag--done">Done</span>';
  const now = currentWeek();
  return now && now.week === w.week ? '<span class="tag tag--now">Current</span>' : "";
};
const weekRow = (w, sub, extra = "") => `
  <a class="row ${extra}" href="#week-${w.week}">
    <span class="row__no">${w.week}</span>
    <span class="row__body"><span class="row__title">${esc(w.module)}</span><span class="row__sub">${esc(sub)}</span></span>
    ${stateTag(w)}
  </a>`;

// ---- Dashboard ----
function renderHome() {
  const now = currentWeek();
  $("#banner").innerHTML = now
    ? `<div><h2>Week ${now.week}: ${esc(now.module)}</h2><p>This week's work: ${esc(now.assignment)}.</p></div>
       <a class="btn btn--gold" href="#week-${now.week}">${done.size ? "Continue learning" : "Start learning"}</a>`
    : `<div><h2>You've ticked off all eight weeks</h2><p>Go back to any lesson whenever you need it.</p></div>
       <a class="btn btn--gold" href="#course">Review the course</a>`;

  $("#progressText").textContent = `${done.size} of ${WEEKS.length} weeks done`;
  $("#spine").innerHTML = WEEKS.map((w) => `
    <a href="#week-${w.week}" class="${done.has(w.week) ? "is-done" : now && now.week === w.week ? "is-now" : ""}"
       aria-label="Week ${w.week}: ${esc(w.module)}${done.has(w.week) ? ", done" : ""}">${w.week}</a>`).join("");
  $("#moduleRows").innerHTML = WEEKS.map((w) => weekRow(w, w.assignment)).join("");

  const focus = now || WEEKS[WEEKS.length - 1];
  $("#nextClass").innerHTML = `
    <div class="panel__head"><h2>Week ${focus.week} live class</h2></div>
    <p style="margin:0 0 4px;font-weight:600">${esc(when(focus))}</p>
    <p class="soft" style="margin:0 0 14px">${esc(focus.module)}</p>
    ${meetLink(focus) ? external(meetLink(focus), "Join class", "btn--gold") : '<span class="tag">Link coming soon</span>'}`;
  $("#assignmentNow").innerHTML = `
    <div class="panel__head"><h2>Assignment</h2></div>
    <p style="margin:0 0 14px">${esc(focus.assignment)}</p>
    ${focus.submitUrl ? external(focus.submitUrl, "Submit assignment", "btn--ghost-dark") : '<span class="tag">Submission link coming soon</span>'}`;
}

// ---- Course grid ----
function renderBooks() {
  $("#books").innerHTML = WEEKS.map((w) => `
    <a class="book" href="#week-${w.week}">
      <span class="book__cover"><span class="book__week">Week ${w.week}</span><span class="book__title">${esc(w.module)}</span></span>
      <span class="book__body">
        <span class="soft">${esc(w.assignment)}</span>
        <span class="book__meta"><span class="soft">${w.recordingUrl ? "Recording ready" : "Recording soon"}</span>${stateTag(w)}</span>
      </span>
    </a>`).join("");
}

// ---- Lesson view ----
function embedUrl(url) {
  let u;
  try { u = new URL(url); } catch (e) { return ""; }
  const host = u.hostname.replace(/^www\./, "");
  const id = (re, s) => { const m = s.match(re); return m ? m[1] : ""; };
  if (host === "youtu.be") { const v = id(/^\/([\w-]{6,})/, u.pathname); return v && `https://www.youtube-nocookie.com/embed/${v}`; }
  if (host === "youtube.com" || host === "m.youtube.com") {
    const v = u.searchParams.get("v") || id(/^\/(?:embed|shorts|live)\/([\w-]{6,})/, u.pathname);
    return v ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v)}` : "";
  }
  if (host === "vimeo.com") { const v = id(/^\/(\d+)\/?$/, u.pathname); return v && `https://player.vimeo.com/video/${v}`; }
  if (host === "drive.google.com") { const v = id(/^\/file\/d\/([\w-]+)/, u.pathname); return v && `https://drive.google.com/file/d/${v}/preview`; }
  return "";
}

let shownWeek = null;
function renderLesson(n) {
  const w = WEEKS.find((x) => x.week === n);
  if (!w) return;
  shownWeek = n;
  const embed = w.recordingUrl ? embedUrl(w.recordingUrl) : "";
  const video = embed
    ? `<iframe src="${esc(embed)}" title="Recording for week ${w.week}" allow="fullscreen; encrypted-media; picture-in-picture" allowfullscreen></iframe>`
    : w.recordingUrl
      ? `<div class="video__msg">This recording opens in a new tab.<br>${external(w.recordingUrl, "Watch recording", "btn--gold")}</div>`
      : `<div class="video__msg">The recording for week ${w.week} will appear here after the live class.</div>`;
  $("#lesson").innerHTML = `
    <div class="video">${video}</div>
    <div class="panel">
      <div class="panel__head"><h2>${esc(w.module)}</h2>${stateTag(w)}</div>
      <p class="soft" style="margin:0 0 14px">Live class: ${esc(when(w))}</p>
      <p style="margin:0"><strong>Assignment:</strong> ${esc(w.assignment)}</p>
      <div class="lesson__actions">
        ${w.resourcesUrl ? external(w.resourcesUrl, "Open resources", "btn--ghost-dark") : '<span class="tag">Resources coming soon</span>'}
        ${w.submitUrl ? external(w.submitUrl, "Submit assignment", "btn--ghost-dark") : '<span class="tag">Submission link coming soon</span>'}
        ${meetLink(w) ? external(meetLink(w), "Join class", "btn--ghost-dark") : ""}
        <button type="button" class="btn btn--gold btn--sm" id="doneBtn">${done.has(w.week) ? "Mark as not done" : "Mark week as done"}</button>
      </div>
    </div>`;
  $("#contentRows").innerHTML = WEEKS.map((x) => weekRow(x, x.assignment, x.week === n ? "is-current" : "")).join("");
  $("#doneBtn").addEventListener("click", () => {
    done.has(w.week) ? done.delete(w.week) : done.add(w.week);
    writeDone(done);
    renderHome(); renderBooks(); renderLesson(n);
  });
}

// ---- Live classes ----
function renderLive() {
  $("#liveRows").innerHTML = WEEKS.map((w) => `
    <div class="row">
      <span class="row__no">${w.week}</span>
      <span class="row__body"><span class="row__title">${esc(w.module)}</span><span class="row__sub">${esc(when(w))}</span></span>
      ${meetLink(w) ? external(meetLink(w), "Join class", "btn--gold") : '<span class="tag">Link coming soon</span>'}
    </div>`).join("");
}

// ---- Views ----
const ALIASES = { schedule: "live", materials: "course" };
function startRouter() {
  OWApp.router({
    fallback: "home",
    resolve: (hash) => {
      const m = hash.match(/^week-([1-8])$/);
      if (m) return { view: "week", nav: "course", title: `Week ${m[1]}` };
      return ALIASES[hash] ? { view: ALIASES[hash] } : null;
    },
    onShow: (r) => {
      // Leaving a lesson removes its video so it stops playing.
      if (r.view === "week") renderLesson(Number(location.hash.split("-")[1]));
      else if (shownWeek) { $("#lesson").innerHTML = ""; shownWeek = null; }
    },
  });
}

// ---- Soft access gate ----
function initGate(onPass) {
  const code = HUB.accessCode;
  if (!code) { onPass(); return; }
  if (sessionStorage.getItem("ow_hub_unlocked") === "1") { onPass(); return; }
  const gate = $("#gate");
  gate.hidden = false;
  document.body.style.overflow = "hidden";
  $("#gateForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const val = $("#gateInput").value.trim();
    if (val === code) {
      sessionStorage.setItem("ow_hub_unlocked", "1");
      gate.hidden = true;
      document.body.style.overflow = "";
      onPass();
    } else {
      $("#gateErr").hidden = false;
    }
  });
}

// ---- Boot ----
async function boot() {
  // If Supabase is configured, pull live schedule/materials; otherwise use the static defaults above.
  if (window.OWDB && OWDB.ready) {
    try {
      const [s, weeks] = await Promise.all([OWDB.getSettings(), OWDB.getWeeks()]);
      if (s) {
        if (s.whatsapp_community) HUB.whatsappCommunity = s.whatsapp_community;
        if (s.instructor_whatsapp) HUB.instructorWhatsApp = s.instructor_whatsapp;
        if (s.default_meeting_url) HUB.defaultMeetingUrl = s.default_meeting_url;
      }
      if (weeks && weeks.length) weeks.forEach((dw) => {
        const w = WEEKS.find((x) => x.week === dw.week);
        if (!w) return;
        if (dw.module) w.module = dw.module;
        if (dw.assignment) w.assignment = dw.assignment;
        w.day = dw.day || ""; w.time = dw.time || "";
        w.meetUrl = dw.meet_url || ""; w.recordingUrl = dw.recording_url || "";
        w.resourcesUrl = dw.resources_url || ""; w.submitUrl = dw.submit_url || "";
      });
    } catch (e) { console.warn("Hub: could not load from the database", e); $("#loadError").hidden = false; }
  } else if (window.OW_SUPABASE && window.OW_SUPABASE.url) {
    $("#loadError").hidden = false; // offline, or the database library did not load
  }
  wireLinks();
  renderHome();
  renderBooks();
  renderLive();
  const loading = $("#loading");
  if (loading) loading.hidden = true;
  startRouter();
}
initGate(boot);

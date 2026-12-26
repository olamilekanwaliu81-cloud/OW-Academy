// ===== OW Digital Publishing Academy, Learning Hub =====
//
// ============================ CONFIG ============================
// Fill these in to go live. Everything works with blanks (shows "coming soon").
const HUB = {
  // Your WhatsApp group/community invite link, e.g. "https://chat.whatsapp.com/XXXXXXXX"
  whatsappCommunity: "",
  // Instructor WhatsApp number, international format, digits only, e.g. "2348012345678"
  instructorWhatsApp: "",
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
  setLink($("#sideCommunity"), HUB.whatsappCommunity);
  // Without an instructor number, "Ask for help" writes to the Academy by email.
  if (instructorUrl()) $("#helpInstructor").href = instructorUrl();
}

// Who is signed in, set by boot(). access: "open", "waiting", "closed" or "none".
let ME = { user: null, admin: false, access: "open" };

// ---- Progress (ticked by the learner, kept on this device for each account) ----
const DONE_KEY = "ow_hub_done";
const owned = (key) => (ME.user ? `${key}:${ME.user.id}` : key);
function writeDone(set) { writeStore(DONE_KEY, [...set]); }

// ---- A week can be ticked only after its live class or its recording ----
// Kept on this device, like the ticks: there are no student accounts to check against.
const SEEN_KEY = "ow_hub_seen";       // { week: "live" or "recording" }
const WATCH_KEY = "ow_hub_watched";   // { week: seconds of the recording actually played }
const WATCH_SHARE = 0.8;              // how much of a recording counts as watched
function readStore(key, empty = {}) {
  try { return JSON.parse(localStorage.getItem(owned(key))) || empty; } catch (e) { return empty; }
}
function writeStore(key, value) {
  try { localStorage.setItem(owned(key), JSON.stringify(value)); } catch (e) { console.warn("Progress could not be saved", e); }
}
let seen = {}, watched = {}, done = new Set();
function loadProgress() {
  seen = readStore(SEEN_KEY);
  watched = readStore(WATCH_KEY);
  done = new Set(readStore(DONE_KEY, []).filter((n) => seen[n])); // a tick needs a class or a recording behind it
}
const currentWeek = () => WEEKS.find((w) => !done.has(w.week)) || null;

const when = (w) => [w.day, w.time].filter(Boolean).join(", ") || "Time to be announced";
const meetLink = (w) => w.meetUrl || HUB.defaultMeetingUrl;
const external = (url, label, cls, data = "") => `<a class="btn ${cls} btn--sm" href="${esc(url)}" target="_blank" rel="noopener" ${data}>${label}</a>`;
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
    ${meetLink(focus) ? external(meetLink(focus), "Join class", "btn--gold", `data-join="${focus.week}"`) : '<span class="tag">Link coming soon</span>'}`;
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
const youtube = (id) => `https://www.youtube-nocookie.com/embed/${id}?enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
function embedUrl(url) {
  let u;
  try { u = new URL(url); } catch (e) { return ""; }
  const host = u.hostname.replace(/^www\./, "");
  const id = (re, s) => { const m = s.match(re); return m ? m[1] : ""; };
  if (host === "youtu.be") { const v = id(/^\/([\w-]{6,})/, u.pathname); return v && youtube(v); }
  if (host === "youtube.com" || host === "m.youtube.com") {
    const v = u.searchParams.get("v") || id(/^\/(?:embed|shorts|live)\/([\w-]{6,})/, u.pathname);
    return v ? youtube(encodeURIComponent(v)) : "";
  }
  if (host === "vimeo.com") { const v = id(/^\/(\d+)\/?$/, u.pathname); return v && `https://player.vimeo.com/video/${v}`; }
  if (host === "drive.google.com") { const v = id(/^\/file\/d\/([\w-]+)/, u.pathname); return v && `https://drive.google.com/file/d/${v}/preview`; }
  return "";
}

// The questions from the public website, so learners need not leave the lesson.
const FAQ = [
  ["Is the program really free?", "Yes, completely. Nobody will ever ask you for money to get started: no tuition and no hidden fees."],
  ["How long does the program take?", "It depends on how fast you learn and how much you put in. The goal is getting you to real paid client work."],
  ["What do I need to join?", "A smartphone or laptop, an internet connection, and commitment. No degree or prior experience."],
  ["How and when do I start earning?", "Once your work is client-ready, we help you take on real paying projects and build an income from your skill."],
  ["Do I get a certificate?", "Yes, a certificate of completion. Your strongest credential is the portfolio of real work you build along the way."],
  ["Can I join from anywhere?", "Classes are in person in Bariga, Lagos and Starlight, Ogbomosho. If you're in neither city, start with the live online option."],
];

const resourceLink = (w) => w.resourcesUrl ? external(w.resourcesUrl, "Open resources", "btn--ghost-dark") : '<span class="tag">Resources coming soon</span>';
const submitLink = (w) => w.submitUrl ? external(w.submitUrl, "Submit assignment", "btn--ghost-dark") : '<span class="tag">Submission link coming soon</span>';

function renderResources() {
  $("#resourceRows").innerHTML = WEEKS.map((w) => `
    <div class="row row--wrap">
      <span class="row__no">${w.week}</span>
      <span class="row__body"><span class="row__title">${esc(w.module)}</span><span class="row__sub">${esc(w.assignment)}</span></span>
      <span class="row__actions">${resourceLink(w)}${submitLink(w)}</span>
    </div>`).join("");
}

// Course content panel: every week, with the steps of the one that is open.
function renderContent() {
  if (!shownWeek) return;
  $("#contentSummary").textContent = `${WEEKS.length} weeks, ${done.size} done`;
  const step = (isDone, title, note) => `<li class="${isDone ? "is-done" : ""}"><b>${title}</b><small>${esc(note)}</small></li>`;
  $("#contentRows").innerHTML = WEEKS.map((w) => {
    const open = w.week === shownWeek;
    return `
    <div class="module ${open ? "is-open" : ""} ${done.has(w.week) ? "is-done" : ""}">
      <a class="module__head" href="#week-${w.week}" ${open ? 'aria-current="true"' : ""}>
        <span class="module__name">Week ${w.week}</span>
        <span class="module__state" aria-label="${done.has(w.week) ? "Done" : ""}"></span>
        <span class="module__title">${esc(w.module)}</span>
      </a>
      ${open ? `<ul class="steps">
        ${step(seen[w.week] === "live", "Join the live class", when(w))}
        ${step(seen[w.week] === "recording", "Watch the recording", w.recordingUrl ? "Ready to watch" : "Comes after the class")}
        ${step(done.has(w.week), "Finish the week", w.assignment)}
      </ul>` : ""}
    </div>`;
  }).join("");
}

let shownWeek = null;
let lessonTab = "overview";
function renderLesson(n) {
  const w = WEEKS.find((x) => x.week === n);
  if (!w) return;
  shownWeek = n;
  lessonTab = "overview";
  const embed = w.recordingUrl ? embedUrl(w.recordingUrl) : "";
  const video = embed
    ? `<iframe src="${esc(embed)}" title="Recording for week ${w.week}" allow="fullscreen; encrypted-media; picture-in-picture" allowfullscreen></iframe>`
    : w.recordingUrl
      ? `<div class="video__msg">This recording opens in a new tab.<br>${external(w.recordingUrl, "Watch recording", "btn--gold", `data-watch="${w.week}"`)}</div>`
      : `<div class="video__msg">The recording for week ${w.week} will appear here after the live class.</div>`;
  const tab = (id, label) => `<button type="button" role="tab" data-tab="${id}" aria-selected="${id === lessonTab}" aria-controls="pane-${id}">${label}</button>`;
  $("#lesson").innerHTML = `
    <div class="video">${video}</div>
    <h2>${esc(w.module)}</h2>
    <div class="lesson__meta"><span>Week ${w.week} of ${WEEKS.length}</span><span>OW Academy</span><span id="lessonState">${stateTag(w) || "Not done yet"}</span></div>
    <div class="lesson__bar">
      <div class="tabs" role="tablist" aria-label="About this week">${tab("overview", "Overview")}${tab("resources", "Resources")}${tab("faq", "FAQ")}</div>
      <div class="lesson__actions">
        ${meetLink(w) ? external(meetLink(w), "Join class", "btn--ghost-dark", `data-join="${w.week}"`) : ""}
        <button type="button" class="btn btn--gold btn--sm" id="doneBtn">Mark week as done</button>
      </div>
    </div>
    <div class="lesson__pane" id="pane-overview" role="tabpanel">
      <p><strong>Live class:</strong> ${esc(when(w))}</p>
      <p><strong>Assignment:</strong> ${esc(w.assignment)}</p>
      <p class="soft lesson__hint" id="doneHint" role="status"></p>
    </div>
    <div class="lesson__pane" id="pane-resources" role="tabpanel" hidden><div class="lesson__links">${resourceLink(w)}${submitLink(w)}</div></div>
    <div class="lesson__pane faq-list" id="pane-faq" role="tabpanel" hidden>
      ${FAQ.map(([q, a]) => `<details name="faq"><summary>${q}</summary><p>${a}</p></details>`).join("")}
    </div>`;
  document.querySelectorAll("#lesson .tabs button").forEach((b) => b.addEventListener("click", () => {
    lessonTab = b.dataset.tab;
    document.querySelectorAll("#lesson .tabs button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
    document.querySelectorAll("#lesson .lesson__pane").forEach((p) => (p.hidden = p.id !== `pane-${lessonTab}`));
  }));
  renderContent();
  refreshDone();
  const frame = $("#lesson iframe");
  player = null;
  if (frame) watchPlayer(frame, w.week);
  // Ticking a week redraws everything but the video, so it keeps playing.
  $("#doneBtn").addEventListener("click", () => {
    if (!done.has(w.week) && !seen[w.week]) return;
    done.has(w.week) ? done.delete(w.week) : done.add(w.week);
    writeDone(done);
    $("#lessonState").innerHTML = stateTag(w) || "Not done yet";
    renderHome(); renderBooks(); renderContent(); renderNotices(); refreshDone();
  });
}

// Updates the button without redrawing the lesson, so a playing video is not restarted.
function refreshDone() {
  const w = WEEKS.find((x) => x.week === shownWeek);
  const btn = $("#doneBtn");
  if (!w || !btn) return;
  const ticked = done.has(w.week);
  btn.textContent = ticked ? "Mark as not done" : "Mark week as done";
  btn.disabled = !ticked && !seen[w.week];
  const hint = $("#doneHint");
  hint.hidden = !btn.disabled;
  if (!btn.disabled) return;
  const percent = player && player.week === w.week && player.duration
    ? Math.floor(((watched[w.week] || 0) / player.duration) * 100) : 0;
  hint.textContent = percent
    ? `You have watched ${percent}% of the recording. Watch ${WATCH_SHARE * 100}% to mark this week done.`
    : w.recordingUrl
      ? "To mark this week done, join the live class or watch the recording."
      : "To mark this week done, join the live class, or watch the recording once it is up.";
}
function markSeen(week, how) {
  if (!seen[week]) { seen[week] = how; writeStore(SEEN_KEY, seen); renderContent(); }
  refreshDone();
}
document.addEventListener("click", (e) => {
  const link = e.target.closest("[data-join], [data-watch]");
  if (!link) return;
  if (link.dataset.join) markSeen(Number(link.dataset.join), "live");
  else markSeen(Number(link.dataset.watch), "recording");
});

// YouTube and Vimeo report where playback is. Only time actually played is
// counted, so skipping to the end does not count.
let player = null;
function watchPlayer(frame, week) {
  const host = new URL(frame.src).hostname;
  const me = { week, frame, last: null, duration: 0, heard: false,
    kind: host.includes("youtube") ? "youtube" : host.includes("vimeo") ? "vimeo" : "other" };
  player = me;
  const ask = () => {
    if (!frame.contentWindow) return;
    if (me.kind === "youtube") frame.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*");
    if (me.kind === "vimeo") frame.contentWindow.postMessage({ method: "addEventListener", value: "timeupdate" }, "*");
  };
  frame.addEventListener("load", () => {
    ask();
    const retry = setInterval(() => (me.heard || player !== me ? clearInterval(retry) : ask()), 1000);
  });
}
window.addEventListener("message", (e) => {
  if (!player || e.source !== player.frame.contentWindow) return;
  let d = e.data;
  if (typeof d === "string") { try { d = JSON.parse(d); } catch (err) { return; } }
  if (!d) return;
  player.heard = true;
  const info = player.kind === "youtube" ? d.info : d.event === "timeupdate" ? d.data : null;
  if (!info) return;
  if (info.duration) player.duration = info.duration;
  const time = player.kind === "youtube" ? info.currentTime : info.seconds;
  if (typeof time !== "number") return;
  const step = player.last === null ? 0 : time - player.last;
  player.last = time;
  if (!(step > 0 && step < 5)) return; // a jump is a skip, not watching
  const n = player.week;
  watched[n] = (watched[n] || 0) + step;
  writeStore(WATCH_KEY, watched);
  if (player.duration && watched[n] >= player.duration * WATCH_SHARE) markSeen(n, "recording");
  else refreshDone();
});
// Google Drive players report nothing: pressing inside one is the best sign available.
window.addEventListener("blur", () => setTimeout(() => {
  if (player && player.kind === "other" && document.activeElement === player.frame) markSeen(player.week, "recording");
}, 0));

// ---- Live classes ----
function renderLive() {
  $("#liveRows").innerHTML = WEEKS.map((w) => `
    <div class="row">
      <span class="row__no">${w.week}</span>
      <span class="row__body"><span class="row__title">${esc(w.module)}</span><span class="row__sub">${esc(when(w))}</span></span>
      ${meetLink(w) ? external(meetLink(w), "Join class", "btn--gold", `data-join="${w.week}"`) : '<span class="tag">Link coming soon</span>'}
    </div>`).join("");
}

// ---- Top bar: search and notifications ----
function renderSearch() {
  const q = $("#searchInput").value.trim().toLowerCase();
  const hits = WEEKS.filter((w) => !q || `week ${w.week} ${w.module} ${w.assignment}`.toLowerCase().includes(q));
  $("#searchResults").innerHTML = hits.length
    ? hits.map((w) => `<a href="#week-${w.week}">${esc(w.module)}<small>Week ${w.week}: ${esc(w.assignment)}</small></a>`).join("")
    : '<p class="drop__empty">No week matches that.</p>';
}
// Only things that are true right now: what is ready for the week you're on.
function renderNotices() {
  const items = [];
  const now = currentWeek();
  if (ME.access === "open" && now) {
    if (meetLink(now)) items.push([`#week-${now.week}`, `Week ${now.week} class link is ready`, when(now)]);
    if (now.recordingUrl) items.push([`#week-${now.week}`, `Week ${now.week} recording is ready`, now.module]);
  }
  if (!$("#profileNudge").hidden) items.push(["#profile", "Finish your profile", "Add your city and WhatsApp number"]);
  $("#notices").innerHTML = items.length
    ? items.map(([href, title, note]) => `<a href="${href}">${esc(title)}<small>${esc(note)}</small></a>`).join("")
    : '<p class="drop__empty">Nothing new right now.</p>';
  $("#bellDot").hidden = !items.length;
}

// ---- Views ----
const ALIASES = { schedule: "live", materials: "course" };
function startRouter() {
  OWApp.router({
    fallback: "home",
    resolve: (hash) => {
      if (ME.access !== "open" && hash !== "profile" && hash !== "settings") return { view: "home" };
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

// ---- Account states other than an approved participant ----
function renderStatus() {
  const mail = esc(ME.user.email);
  const texts = {
    waiting: ["Your application is being reviewed", "Your classes open here once you're approved, and we'll email you then. You can fill in your profile now.", '<a class="btn btn--gold btn--sm" href="#profile">Open my profile</a>'],
    closed: ["Your place is closed", "If you think this is a mistake, write to hello@owpublishiing.com.", ""],
    none: [`We can't find an application for ${mail}`, "Apply with this email address, or log out and sign in with the one you applied with.", '<a class="btn btn--gold btn--sm" href="/register">Apply free</a>'],
  };
  const [title, text, action] = texts[ME.access] || texts.none;
  $("#status").innerHTML = `<h2>${title}</h2><p class="soft">${text}</p>${action}`;
  $("#status").hidden = false;
  $("#homeCourse").hidden = true;
  document.querySelectorAll('.side__nav a[href="#course"], .side__nav a[href="#live"], .side__nav a[href="#resources"]').forEach((a) => (a.hidden = true));
  $("#searchDrop").hidden = true;
}

// ---- Boot ----
async function loadCourse() {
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
}

// Nothing to show without a connection: say so and stop.
function cannotLoad() {
  $("#loading").hidden = true;
  $("#loadError").hidden = false;
}

async function boot() {
  const configured = !!(window.OW_SUPABASE && window.OW_SUPABASE.url);
  if (configured) {
    if (!(window.OWDB && OWDB.ready)) { cannotLoad(); return; }
    const user = await OWDB.sessionUser();
    if (!user) { location.replace("/hub-login"); return; }
    ME.user = user;
    try {
      ME.admin = await OWDB.isAdmin();
      ME.access = ME.admin ? "open" : await OWDB.myAccess();
      if (ME.access === "open") await loadCourse();
    } catch (e) { console.warn("Hub: could not load from the database", e); cannotLoad(); return; }
    $("#logoutBtn").hidden = false;
    $("#logoutBtn").addEventListener("click", async () => { await OWDB.signOut(); location.replace("/hub-login"); });
    // Signing out in another tab closes this one too.
    OWDB.client.auth.onAuthStateChange((event) => { if (event === "SIGNED_OUT") location.replace("/hub-login"); });
  }
  loadProgress();
  wireLinks();
  renderHome();
  renderBooks();
  renderLive();
  renderResources();
  renderSearch();
  renderNotices();
  $("#searchInput").addEventListener("input", renderSearch);
  if (ME.access !== "open") renderStatus();
  if (ME.admin && window.self !== window.top) $("#logoutBtn").hidden = true;
  $("#loading").hidden = true;
  startRouter();
  if (ME.user) {
    try { await OWProfile.start(ME); renderNotices(); }
    catch (e) { console.warn("Profile could not be loaded", e); $("#loadError").hidden = false; }
  }
}
boot();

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
  if (url) { el.href = url; el.classList.remove("is-disabled"); }
  else { el.href = "#"; el.setAttribute("aria-disabled", "true"); el.classList.add("is-disabled"); }
}
function wireLinks() {
  const instructorUrl = HUB.instructorWhatsApp
    ? `https://wa.me/${HUB.instructorWhatsApp}?text=${encodeURIComponent("Hi, I'm a learner in the OW Academy and I need help with ")}`
    : "";
  ["#qaCommunity", "#navCommunity", "#bandCommunity"].forEach((s) => setLink($(s), HUB.whatsappCommunity));
  setLink($("#qaInstructor"), instructorUrl);
}

// ---- Render live session schedule ----
function renderSchedule() {
  const host = $("#scheduleList");
  host.innerHTML = WEEKS.map((w) => {
    const when = (w.day || w.time) ? `${esc(w.day)}${w.day && w.time ? " · " : ""}${esc(w.time)}` : "Time to be announced";
    const link = w.meetUrl || HUB.defaultMeetingUrl;
    const action = link
      ? `<a class="btn btn--gold btn--sm" href="${esc(link)}" target="_blank" rel="noopener">Join session</a>`
      : `<span class="pill pill--muted">Link coming soon</span>`;
    return `
      <div class="srow" data-reveal>
        <span class="srow__week">Week ${pad(w.week)}</span>
        <div class="srow__main">
          <h3 class="srow__module">${esc(w.module)}</h3>
          <p class="srow__when">${when}</p>
        </div>
        <div class="srow__action">${action}</div>
      </div>`;
  }).join("");
}

// ---- Render lesson materials ----
function matLink(url, label, soonLabel) {
  return url
    ? `<a class="matlink" href="${esc(url)}" target="_blank" rel="noopener">${label}</a>`
    : `<span class="matlink matlink--soon">${soonLabel}</span>`;
}
function renderMaterials() {
  const host = $("#materialsList");
  host.innerHTML = WEEKS.map((w) => `
    <article class="matcard" data-reveal>
      <div class="matcard__top">
        <span class="matcard__week">Week ${pad(w.week)}</span>
        <h3 class="matcard__module">${esc(w.module)}</h3>
      </div>
      <div class="matcard__links">
        ${matLink(w.recordingUrl, "▶ Watch recording", "▶ Recording coming soon")}
        ${matLink(w.resourcesUrl, "📎 Resources & slides", "📎 Resources coming soon")}
      </div>
      <div class="matcard__assign">
        <p class="matcard__assign-label">Assignment</p>
        <p class="matcard__assign-text">${esc(w.assignment)}</p>
        ${w.submitUrl
          ? `<a class="btn btn--ghost-dark btn--sm" href="${esc(w.submitUrl)}" target="_blank" rel="noopener">Submit assignment</a>`
          : `<span class="pill pill--muted">Submission opens in Week ${w.week}</span>`}
      </div>
    </article>`).join("");
}

// ---- Scroll reveal ----
function initReveal() {
  const els = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); } });
    }, { threshold: 0.08, rootMargin: "0px 0px -5% 0px" });
    els.forEach((el) => io.observe(el));
  } else {
    els.forEach((el) => el.classList.add("is-visible"));
  }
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

// ---- Mobile nav toggle ----
function initNav() {
  const nav = $(".nav"), toggle = $(".nav__toggle");
  if (!toggle) return;
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  nav.querySelectorAll(".nav__links a, .nav__cta").forEach((a) =>
    a.addEventListener("click", () => { nav.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); })
  );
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
    } catch (e) { console.warn("Hub: using static content (DB load failed)", e); }
  }
  wireLinks();
  renderSchedule();
  renderMaterials();
  initReveal();
  initNav();
}
initGate(boot);

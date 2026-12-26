// ===== OW Academy app shell: icons, sidebar and in-page views =====
(function () {
  const PATHS = {
    home: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/>',
    book: '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10"/>',
    video: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="M15 10l6-3v10l-6-3z"/>',
    chat: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7"/><path d="M12 17h.01"/>',
    inbox: '<path d="M4 13l3-8h10l3 8v6H4z"/><path d="M4 13h5l1 3h4l1-3h5"/>',
    users: '<circle cx="9" cy="9" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 6a3.5 3.5 0 0 1 0 6.5M18 15a6 6 0 0 1 3 5"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    layers: '<path d="M12 4l9 5-9 5-9-5z"/><path d="M3 14l9 5 9-5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    out: '<path d="M10 4H5v16h5"/><path d="M15 8l4 4-4 4M19 12H9"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    calendar: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>',
    bookmark: '<path d="M6 4h12v17l-6-4-6 4z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
    download: '<path d="M12 4v11"/><path d="M7 11l5 5 5-5"/><path d="M5 20h14"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  };
  const icon = (name) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${PATHS[name] || ""}</svg>`;

  document.querySelectorAll("[data-icon]").forEach((el) => el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon)));

  // Sidebar drawer on small screens
  const menu = document.querySelector(".menu"), scrim = document.querySelector(".scrim");
  function setSide(open) {
    document.body.classList.toggle("side-open", open);
    if (scrim) scrim.hidden = !open;
    if (menu) menu.setAttribute("aria-expanded", String(open));
  }
  if (menu) menu.addEventListener("click", () => setSide(!document.body.classList.contains("side-open")));
  if (scrim) scrim.addEventListener("click", () => setSide(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setSide(false); });
  document.querySelectorAll(".side a").forEach((a) => a.addEventListener("click", () => setSide(false)));

  // Drop-down menus (<details class="drop">): one open at a time, closed by
  // choosing something, pressing outside or Escape.
  const drops = () => Array.from(document.querySelectorAll("details.drop[open]"));
  document.addEventListener("click", (e) => {
    drops().forEach((d) => {
      if (!d.contains(e.target) || e.target.closest(".drop__panel a, .drop__panel button")) d.open = false;
    });
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") drops().forEach((d) => (d.open = false)); });

  // Views: <section data-view="name" data-title="Title">, shown by the URL hash.
  // resolve(hash) may turn a hash such as "week-3" into { view, nav, title }.
  function router({ fallback, resolve, onShow } = {}) {
    const views = Array.from(document.querySelectorAll("[data-view]"));
    function show() {
      const hash = location.hash.slice(1);
      let r = (resolve && resolve(hash)) || { view: hash };
      if (!views.some((v) => v.dataset.view === r.view)) r = { view: fallback };
      const el = views.find((v) => v.dataset.view === r.view);
      views.forEach((v) => (v.hidden = v !== el));
      const title = document.getElementById("pageTitle");
      if (title) title.textContent = r.title || el.dataset.title || "";
      document.querySelectorAll(".side__nav a[href^='#']").forEach((a) => {
        if (a.getAttribute("href") === "#" + (r.nav || r.view)) a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
      });
      drops().forEach((d) => (d.open = false));
      if (onShow) onShow(r);
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", show);
    show();
    return { refresh: show };
  }

  window.OWApp = { icon, router };
})();

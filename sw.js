// OW Academy service worker: makes the site installable and usable on a weak network.
// Network first, so a new upload shows straight away. Saved copies are only used offline.
const CACHE = "ow-v2";

// The only pages that may open from a saved copy. Admin, course content and
// registration always need the network: offline they would not work correctly.
const OFFLINE_PAGES = ["/", "/hub", "/ops"];

const SAVE_FIRST = [
  "/offline", "/", "/hub",
  "/styles.css", "/app.css", "/app.js", "/hub.js", "/profile.js", "/script.js", "/db.js", "/supabase-config.js", "/pwa.js",
  "/favicon.svg", "/Logo/OW_Logo_Monogram_Simple.png", "/icons/icon-192.png",
];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((cache) =>
    // One at a time, so a single missing file does not stop the install.
    Promise.all(SAVE_FIRST.map((url) => cache.add(url).catch(() => {})))
  ));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith("ow-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  // Never touch form sends, the database or other websites.
  if (req.method !== "GET" || url.origin !== location.origin) return;

  const isPage = req.mode === "navigate";
  const mayKeep = !isPage || OFFLINE_PAGES.includes(url.pathname);

  e.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (mayKeep && res.status === 200 && !res.redirected) {
        const copy = res.clone();
        e.waitUntil(caches.open(CACHE).then((cache) => cache.put(url.pathname, copy)));
      }
      return res;
    } catch (err) {
      const saved = mayKeep && await caches.match(url.pathname);
      if (saved) return saved;
      if (isPage) return (await caches.match("/offline")) || Response.error();
      throw err;
    }
  })());
});

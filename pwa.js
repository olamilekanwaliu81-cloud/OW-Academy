// Turns the site into an installable app.
(function () {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch((e) => console.warn("App setup failed", e));
    });
  }

  // "Install app" button, shown only where the browser offers installing.
  // (On iPhone there is no such offer: use Share, then "Add to Home Screen".)
  const btn = document.getElementById("installBtn");
  if (!btn) return;
  let offer = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    offer = e;
    btn.hidden = false;
  });
  btn.addEventListener("click", async () => {
    if (!offer) return;
    btn.hidden = true;
    offer.prompt();
    offer = null;
  });
  window.addEventListener("appinstalled", () => { btn.hidden = true; });
})();

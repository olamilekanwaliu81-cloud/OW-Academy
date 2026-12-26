// Turns the site into an installable app.
(function () {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch((e) => console.warn("App setup failed", e));
    });
  }

  // "Install app" button. Where the browser can't offer installing itself
  // (iPhone, Safari), the button explains how to do it.
  const btn = document.getElementById("installBtn");
  if (!btn) return;
  const card = btn.closest("[data-install]");
  const show = (yes) => { btn.hidden = !yes; if (card) card.hidden = !yes; };
  const running = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const framed = window.self !== window.top; // a preview inside the admin dashboard
  show(!running && !framed);

  let offer = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    offer = e;
    show(!framed);
  });
  window.addEventListener("appinstalled", () => show(false));

  function steps() {
    const ua = navigator.userAgent;
    if (/iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1))
      return "Tap the Share button, then choose “Add to Home Screen”.";
    if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Edg|Firefox/.test(ua))
      return "In the Safari menu bar, open File and choose “Add to Dock”.";
    if (/Firefox/.test(ua) && !/Android/.test(ua))
      return "Firefox on a computer can’t install web apps. Open this page in Chrome or Edge.";
    return "Open your browser’s menu and choose “Install app” or “Add to Home screen”. If you don’t see it, the app may already be installed.";
  }
  btn.addEventListener("click", () => {
    if (offer) { offer.prompt(); offer = null; return; }
    const box = document.createElement("dialog");
    box.style.cssText = "margin:auto;max-width:320px;border:0;border-radius:18px;padding:22px;box-shadow:0 24px 60px -20px rgba(14,27,51,.45);font:400 15px/1.6 Inter,sans-serif;color:#0E1B33;text-align:left";
    box.innerHTML = `<strong style="display:block;margin-bottom:6px">Install the app</strong><p style="margin:0 0 16px">${steps()}</p><form method="dialog"><button class="btn btn--gold btn--sm">Got it</button></form>`;
    document.body.appendChild(box);
    box.addEventListener("close", () => box.remove());
    box.showModal();
  });
})();

// ===== OW Academy: sign up, log in, reset password =====
(function () {
  const $ = (s) => document.querySelector(s);
  const form = $("#authForm"), msg = $("#msg");
  const email = $("#email"), password = $("#password"), code = $("#code");
  const MIN_PASSWORD = 8;
  const RESEND_AFTER = 60; // seconds

  // Read this before the address changes: a failed Google sign-in reports here.
  const returned = new URLSearchParams(location.hash.slice(1) + "&" + location.search.slice(1));
  const returnedError = returned.get("error_description");

  const MODES = {
    signup: { title: "Sign up", submit: "Sign up", busy: "Creating your account…", password: `Password (${MIN_PASSWORD}+ characters)`, code: true,
              swap: 'Already have an account? <a href="#login">Log in</a>', or: "Or sign up with email" },
    login:  { title: "Log in", submit: "Log in", busy: "Logging in…", password: "Password", code: false,
              swap: 'New here? <a href="#signup">Sign up</a>', or: "Or log in with email" },
    reset:  { title: "Reset password", submit: "Save new password", busy: "Saving…", password: `New password (${MIN_PASSWORD}+ characters)`, code: true,
              swap: '<a href="#login">Back to log in</a>', or: "Or use your email" },
  };
  let mode = "login";
  let verifiedFor = ""; // set once a code is accepted, so a retry does not need a new one

  function say(text, isError) {
    msg.textContent = text || "";
    msg.hidden = !text;
    msg.classList.toggle("is-error", !!isError);
  }

  function show() {
    const hash = location.hash.slice(1);
    mode = MODES[hash] ? hash : "login";
    const m = MODES[mode];
    $("#title").textContent = m.title;
    document.title = `${m.title}, OW Digital Publishing Academy`;
    $("#submit").textContent = m.submit;
    $("#switch").innerHTML = m.swap;
    $("#orText").textContent = m.or;
    password.placeholder = m.password;
    password.autocomplete = m.code ? "new-password" : "current-password";
    $("#passwordLabel").textContent = m.password;
    $("#codeRow").hidden = !m.code;
    $("#forgotRow").hidden = mode !== "login";
    $("#fine").hidden = mode !== "signup";
    say("");
  }

  const goToHub = (firstTime) => location.replace(firstTime ? "/hub#profile" : "/hub");

  function showSignedIn(user) {
    $("#formView").hidden = true;
    $("#signedIn").hidden = false;
    $("#who").textContent = user.email;
  }

  // ---- Get code ----
  let countdown = null;
  function startCountdown() {
    const btn = $("#getCode");
    let left = RESEND_AFTER;
    btn.disabled = true;
    const tick = () => {
      btn.textContent = left ? `Resend (${left}s)` : "Resend code";
      if (!left) { btn.disabled = false; clearInterval(countdown); }
      left -= 1;
    };
    clearInterval(countdown);
    tick();
    countdown = setInterval(tick, 1000);
  }

  $("#getCode").addEventListener("click", async () => {
    if (!email.value.trim() || !email.checkValidity()) { say("Enter your email address first.", true); email.focus(); return; }
    const btn = $("#getCode");
    btn.disabled = true;
    btn.textContent = "Sending…";
    say("");
    try {
      await OWDB.mail({ kind: "account_code", email: email.value.trim() });
      startCountdown();
      say("If that email has an application, a code is on its way. Check your spam folder too.");
      code.focus();
    } catch (e) {
      console.warn("Code request failed", e);
      btn.disabled = false;
      btn.textContent = "Get code";
      say("We couldn't send a code just now. Please try again in a little while.", true);
    }
  });

  // ---- Submit ----
  async function logIn() {
    await OWDB.signIn(email.value.trim(), password.value);
    goToHub(false);
  }

  async function setUp() {
    const address = email.value.trim().toLowerCase();
    if (verifiedFor !== address) {
      await OWDB.verifyCode(address, code.value.replace(/\D/g, ""));
      verifiedFor = address;
    }
    await OWDB.setPassword(password.value);
    goToHub(mode === "signup");
  }

  function explain(e) {
    const text = String((e && e.message) || "");
    const id = e && e.code;
    if (/invalid login credentials/i.test(text)) return "That email or password isn't right. New here? Choose Sign up below.";
    if (id === "otp_expired" || /token has expired|invalid/i.test(text)) return "That code is wrong or has expired. Press Get code for a new one.";
    if (id === "weak_password") return "Choose a stronger password: longer, with letters and numbers.";
    if (/rate limit|too many/i.test(text)) return "Too many tries. Wait a few minutes and try again.";
    return "That didn't work. Check your network and try again.";
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    say("");
    const needsCode = MODES[mode].code;
    if (!email.value.trim() || !email.checkValidity()) { say("Enter your email address.", true); email.focus(); return; }
    if (needsCode && password.value.length < MIN_PASSWORD) { say(`Your password needs at least ${MIN_PASSWORD} characters.`, true); password.focus(); return; }
    if (!password.value) { say("Enter your password.", true); password.focus(); return; }
    if (needsCode && !/^\d{6,10}$/.test(code.value.trim()) && verifiedFor !== email.value.trim().toLowerCase()) {
      say("Press Get code, then type the number we email you.", true); code.focus(); return;
    }
    const btn = $("#submit");
    btn.disabled = true;
    btn.textContent = MODES[mode].busy;
    try {
      await (needsCode ? setUp() : logIn());
    } catch (e) {
      console.warn("Account step failed", e);
      say(explain(e), true);
      btn.disabled = false;
      btn.textContent = MODES[mode].submit;
    }
  });

  $("#peek").addEventListener("click", () => {
    const showIt = password.type === "password";
    password.type = showIt ? "text" : "password";
    $("#peek").textContent = showIt ? "Hide" : "Show";
    $("#peek").setAttribute("aria-pressed", String(showIt));
  });

  $("#logout").addEventListener("click", async () => { await OWDB.signOut(); location.reload(); });
  window.addEventListener("hashchange", show);

  // ---- Start ----
  async function start() {
    show();
    if (!(window.OWDB && OWDB.ready)) {
      say("We couldn't connect. Check your network and reload this page.", true);
      $("#submit").disabled = true;
      $("#getCode").disabled = true;
      return;
    }
    if (returnedError) {
      say(/signups? not allowed/i.test(returnedError)
        ? "There's no account for that Google email yet. Sign up below with the email you applied with."
        : "Google sign-in didn't finish. Please try again.", true);
    }

    const user = await OWDB.sessionUser();
    if (user) {
      if (sessionStorage.getItem("ow_google")) { sessionStorage.removeItem("ow_google"); goToHub(false); return; }
      showSignedIn(user);
      return;
    }

    // The Google button appears only once Google sign-in is switched on in Supabase.
    if (await OWDB.providerEnabled("google")) {
      $("#social").hidden = false;
      $("#googleBtn").addEventListener("click", async () => {
        sessionStorage.setItem("ow_google", "1");
        try { await OWDB.signInWithGoogle(location.origin + "/hub-login"); }
        catch (e) { say("Google sign-in didn't start. Please try again.", true); }
      });
    }
  }
  start();
})();

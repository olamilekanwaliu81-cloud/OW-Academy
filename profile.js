// ===== Learning Hub: Profile (picture, details) and Settings (email, password) =====
window.OWProfile = (function () {
  const q = (s) => document.querySelector(s);
  const DETAILS = ["fullname", "whatsapp", "address", "city", "state", "hometown"];
  const NEEDED = ["fullname", "whatsapp", "city", "hometown"];
  let me = null;
  let profile = {};
  let photoUrl = "";

  function say(id, text, isError) {
    const el = q(id);
    el.textContent = text || "";
    el.hidden = !text;
    el.classList.toggle("is-error", !!isError);
  }
  // One action at a time, with the button saying what is happening.
  async function working(button, label, job) {
    const before = button.textContent;
    button.disabled = true;
    button.textContent = label;
    try { return await job(); }
    finally {
      button.disabled = false;
      if (button.textContent === label) button.textContent = before;
    }
  }

  // ---- Picture ----
  const initials = () => (profile.fullname || me.user.email || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
  function drawPhoto() {
    q("#accountDrop").hidden = false;
    q("#topName").textContent = profile.fullname || me.user.email.split("@")[0];
    [q("#topAvatar"), q("#photoPreview")].forEach((el) => {
      el.textContent = photoUrl ? "" : initials();
      el.style.backgroundImage = photoUrl ? `url("${photoUrl}")` : "";
    });
    q("#photoRemove").hidden = !profile.photo_path;
    q("#photoPick").textContent = profile.photo_path ? "Change picture" : "Upload picture";
  }

  // Square, 512px JPEG: small to upload, and the same shape everywhere.
  async function squareJpeg(file) {
    const image = await createImageBitmap(file, { imageOrientation: "from-image" });
    const side = Math.min(image.width, image.height);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.min(512, side);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
    return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("The picture could not be prepared"))), "image/jpeg", 0.85));
  }

  async function setPhoto(path) {
    const old = profile.photo_path;
    profile = await OWDB.saveProfile({ user_id: me.user.id, photo_path: path });
    photoUrl = path ? (await OWDB.photoUrls([path]))[path] || "" : "";
    drawPhoto();
    if (old && old !== path) OWDB.removePhoto(old).catch((e) => console.warn("The old picture was not removed", e));
  }

  function wirePhoto() {
    q("#photoPick").addEventListener("click", () => q("#photoFile").click());
    q("#photoFile").addEventListener("change", async (e) => {
      const file = e.target.files[0];
      e.target.value = "";
      if (!file) return;
      say("#photoMsg", "");
      let blob;
      try { blob = await squareJpeg(file); }
      catch (err) { say("#photoMsg", "We couldn't read that file as a picture. Choose a JPG or PNG.", true); return; }
      try {
        await working(q("#photoPick"), "Uploading…", async () => {
          const path = `${me.user.id}/${Date.now()}.jpg`;
          await OWDB.uploadPhoto(path, blob);
          await setPhoto(path);
        });
        drawPhoto();
        say("#photoMsg", "Picture saved.");
      } catch (err) { console.warn("Picture upload failed", err); say("#photoMsg", "Your picture was not saved. Check your network and try again.", true); }
    });
    q("#photoRemove").addEventListener("click", async () => {
      say("#photoMsg", "");
      try { await working(q("#photoRemove"), "Removing…", () => setPhoto("")); drawPhoto(); say("#photoMsg", "Picture removed."); }
      catch (err) { console.warn("Picture removal failed", err); say("#photoMsg", "The picture was not removed. Try again.", true); }
    });
  }

  // ---- Details ----
  const complete = () => NEEDED.every((k) => String(profile[k] || "").trim());
  function fillDetails(source) {
    const form = q("#detailsForm");
    DETAILS.forEach((k) => (form.elements[k].value = source[k] || ""));
    q("#profileNudge").hidden = me.admin || me.access !== "open" || complete();
  }
  function wireDetails() {
    const form = q("#detailsForm");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      say("#detailsMsg", "");
      const row = { user_id: me.user.id };
      DETAILS.forEach((k) => (row[k] = form.elements[k].value.trim()));
      try {
        await working(form.querySelector("[type=submit]"), "Saving…", async () => { profile = await OWDB.saveProfile(row); });
        fillDetails(profile);
        drawPhoto();
        say("#detailsMsg", "Details saved.");
      } catch (err) { console.warn("Details not saved", err); say("#detailsMsg", "Your details were not saved. Check your network and try again.", true); }
    });
  }

  // ---- Email ----
  function wireEmail() {
    const form = q("#emailForm"), wrap = q("#emailCodeWrap"), button = q("#emailSubmit");
    let sentTo = "";
    const reset = () => { sentTo = ""; wrap.hidden = true; form.elements.code.value = ""; button.textContent = "Send code"; };
    form.elements.newEmail.addEventListener("input", () => { if (sentTo) reset(); });
    const reasons = {
      "email in use": "That address already belongs to another account or application.",
      "wrong code": "That code isn't right.",
      "code expired": "That code has expired. Change the address to get a new one.",
      "wait": "Wait a minute before asking for another code.",
    };
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      say("#emailMsg", "");
      const newEmail = form.elements.newEmail.value.trim().toLowerCase();
      if (!newEmail || !form.elements.newEmail.checkValidity()) { say("#emailMsg", "Enter the new email address.", true); return; }
      if (newEmail === me.user.email.toLowerCase()) { say("#emailMsg", "That's already your address.", true); return; }
      try {
        if (!sentTo) {
          await working(button, "Sending…", () => OWDB.mail({ kind: "email_code", newEmail }));
          sentTo = newEmail;
          wrap.hidden = false;
          button.textContent = "Change email";
          say("#emailMsg", `We sent a code to ${newEmail}.`);
          form.elements.code.focus();
          return;
        }
        await working(button, "Changing…", async () => {
          await OWDB.mail({ kind: "email_confirm", newEmail: sentTo, code: form.elements.code.value.replace(/\D/g, "") });
          await OWDB.refreshSession();
          me.user = await OWDB.sessionUser();
        });
        q("#currentEmail").textContent = me.user.email;
        form.elements.newEmail.value = "";
        reset();
        say("#emailMsg", "Email changed. Use the new address next time you log in.");
      } catch (err) {
        console.warn("Email change failed", err);
        say("#emailMsg", reasons[err.reason] || "That didn't work. Check your network and try again.", true);
      }
    });
  }

  // ---- Password ----
  function wirePassword() {
    const form = q("#passwordForm");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      say("#passwordMsg", "");
      const value = form.elements.password.value;
      if (value.length < 8) { say("#passwordMsg", "Use at least 8 characters.", true); return; }
      if (value !== form.elements.again.value) { say("#passwordMsg", "The two passwords don't match.", true); return; }
      try {
        await working(form.querySelector("[type=submit]"), "Saving…", () => OWDB.setPassword(value));
        form.reset();
        say("#passwordMsg", "Password saved.");
      } catch (err) {
        console.warn("Password not saved", err);
        say("#passwordMsg", err.code === "reauthentication_needed"
          ? "For safety, log out and use Forgot password to set a new one."
          : err.code === "weak_password" ? "Choose a stronger password." : "Your password was not saved. Try again.", true);
      }
    });
  }

  async function start(who) {
    me = who;
    q("#currentEmail").textContent = me.user.email;
    q("#adminNote").hidden = !me.admin;
    q("#adminSettingsNote").hidden = !me.admin;
    q("#emailForm").hidden = me.admin;
    q("#passwordForm").hidden = me.admin;

    const [saved, applied] = await Promise.all([OWDB.getProfile(me.user.id), OWDB.myApplication()]);
    profile = saved || {};
    // A new account starts from what was typed on the application.
    const first = saved && saved.fullname ? saved : Object.assign({}, saved, {
      fullname: applied ? applied.fullname : "",
      whatsapp: applied ? applied.whatsapp : "",
      city: applied ? String(applied.location || "").split(",")[0].trim() : "",
    });
    fillDetails(first);
    if (profile.photo_path) {
      try { photoUrl = (await OWDB.photoUrls([profile.photo_path]))[profile.photo_path] || ""; }
      catch (e) { console.warn("Picture could not be shown", e); }
    }
    drawPhoto();
    wirePhoto();
    wireDetails();
    wireEmail();
    wirePassword();
  }

  return { start };
})();

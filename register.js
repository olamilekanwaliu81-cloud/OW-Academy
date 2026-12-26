// ===== OW Digital Publishing Academy, Registration =====
//
// ---- CONFIG: set these to go live (all optional) ----
// 1) FORMSPREE_ENDPOINT, receive applications by email. Create a free form at
//    https://formspree.io and paste its endpoint, e.g. "https://formspree.io/f/abcdwxyz".
// 2) WHATSAPP_NUMBER, your WhatsApp number in international format, digits only,
//    e.g. "2348012345678". Lets applicants send their details straight to you on WhatsApp.
// 3) WHATSAPP_COMMUNITY_URL, your WhatsApp group/community invite link,
//    e.g. "https://chat.whatsapp.com/XXXXXXXX". Shown as a button after they apply.
const FORMSPREE_ENDPOINT = "";
const WHATSAPP_NUMBER = "";
const WHATSAPP_COMMUNITY_URL = "";
// -----------------------------------------------------

// Scroll reveal (same behaviour as the home page)
const revealEls = document.querySelectorAll('[data-reveal]');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -5% 0px' });
  revealEls.forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('is-visible'));
}

const form = document.getElementById('regForm');
const errBox = document.querySelector('.form__err');
const successBox = document.getElementById('success');
const formWrap = document.getElementById('form');

// Mark fields "touched" so invalid styling only appears after interaction
form.querySelectorAll('input, select, textarea').forEach((el) => {
  el.addEventListener('blur', () => el.classList.add('touched'));
});

function showError(msg) {
  errBox.textContent = msg;
  errBox.hidden = false;
  errBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function collect() {
  const data = {};
  new FormData(form).forEach((v, k) => { data[k] = typeof v === 'string' ? v.trim() : v; });
  data.consent = form.consent.checked ? 'Yes' : 'No';
  data.submittedAt = new Date().toISOString();
  return data;
}

function saveLocally(data) {
  try {
    const key = 'ow_academy_applications';
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    list.push(data);
    localStorage.setItem(key, JSON.stringify(list));
  } catch (e) { /* storage may be unavailable; non-fatal */ }
}

function waMessage(data) {
  return (
    `New OW Academy application%0A` +
    `----------------------------%0A` +
    `Name: ${data.fullname || ''}%0A` +
    `Email: ${data.email || ''}%0A` +
    `WhatsApp: ${data.whatsapp || ''}%0A` +
    `Location: ${data.location || ''}%0A` +
    `Status: ${data.status || ''}%0A` +
    `Track: ${data.track || ''}%0A` +
    `Preferred start: ${data.cohort || '-'}%0A` +
    `Heard via: ${data.referral || '-'}%0A` +
    `Why: ${data.motivation || ''}`
  );
}

function showSuccess(data) {
  const nameEl = document.getElementById('successName');
  if (nameEl && data.fullname) nameEl.textContent = data.fullname.split(' ')[0];

  // WhatsApp community button
  const wc = document.getElementById('waCommunity');
  if (wc && WHATSAPP_COMMUNITY_URL) { wc.href = WHATSAPP_COMMUNITY_URL; wc.hidden = false; }

  // WhatsApp direct-send fallback
  const note = document.getElementById('waSendNote');
  const waSend = document.getElementById('waSend');
  if (note && waSend && WHATSAPP_NUMBER) {
    waSend.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${waMessage(data)}`;
    note.hidden = false;
  }

  formWrap.hidden = true;
  successBox.hidden = false;
  successBox.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-visible'));
  successBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

const submitBtn = form.querySelector('button[type="submit"]');
let sending = false; // true from the first press until we know the outcome

function setSending(on) {
  sending = on;
  submitBtn.disabled = on;
  submitBtn.textContent = on ? 'Submitting…' : 'Submit application';
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (sending) return; // ignore double presses
  errBox.hidden = true;
  form.querySelectorAll('input, select, textarea').forEach((el) => el.classList.add('touched'));

  if (!form.checkValidity()) {
    showError('Please fill in all required fields (marked *) before submitting.');
    const firstInvalid = form.querySelector(':invalid');
    if (firstInvalid) firstInvalid.focus();
    return;
  }

  setSending(true); // lock the button before any network request starts
  const data = collect();
  saveLocally(data);

  const fail = (msg) => { setSending(false); showError(msg); };

  // Save to Supabase when the site is configured for it. Success is only
  // shown once the database has the application.
  if (window.OW_SUPABASE && window.OW_SUPABASE.url) {
    if (!(window.OWDB && OWDB.ready)) {
      fail('We could not connect. Check your network, reload this page and try again.');
      return;
    }

    let alreadyReceived = false;
    try {
      await OWDB.addApplication({
        fullname: data.fullname, email: data.email, whatsapp: data.whatsapp,
        location: data.location, status: data.status, track: data.track,
        cohort: data.cohort, motivation: data.motivation, referral: data.referral,
        consent: data.consent === 'Yes',
      });
    } catch (err) {
      // 23505 = this email is already in the database (one application per email).
      if (err && err.code === '23505') {
        alreadyReceived = true;
      } else {
        console.warn('Application was not saved', err);
        fail('Your application did not go through. Check your network and press Submit again. It will only be counted once.');
        return;
      }
    }

    // Email the admin about new applications only (never for a repeat).
    if (!alreadyReceived && OWDB.sendMail) {
      try {
        await OWDB.sendMail({ kind: 'new_application', application: {
          fullname: data.fullname, email: data.email, whatsapp: data.whatsapp,
          location: data.location, status: data.status, track: data.track,
          cohort: data.cohort, motivation: data.motivation, referral: data.referral,
        }});
      } catch (err) { console.warn('Admin notification email failed', err); }
    }
  }

  // If a Formspree/Getform endpoint is configured, POST to it.
  if (FORMSPREE_ENDPOINT) {
    try {
      const res = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Submission failed');
    } catch (err) {
      fail('Something went wrong sending your application. Please try again, or contact us on WhatsApp.');
      return;
    }
  }

  // The button stays locked: the form is replaced by the success message.
  showSuccess(data);
});

// ---- Mobile nav toggle (same behaviour as the home page) ----
const nav = document.querySelector('.nav');
const toggle = document.querySelector('.nav__toggle');
if (toggle) {
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  nav.querySelectorAll('.nav__links a, .nav__cta, .nav__login').forEach((a) =>
    a.addEventListener('click', () => {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    })
  );
}

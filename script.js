// ===== OW Digital Publishing Academy =====

// Scroll reveal
const revealEls = document.querySelectorAll('[data-reveal]');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('is-visible');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
  revealEls.forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('is-visible'));
}

// Mobile menu
const nav = document.querySelector('.nav');
const toggle = document.querySelector('.nav__toggle');
if (toggle) {
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  nav.querySelectorAll('.nav__links a, .nav__cta').forEach((a) =>
    a.addEventListener('click', () => {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    })
  );
}

// Application form, client-side confirmation.
// Replace the form's action with your Formspree/Getform endpoint (or LMS enrolment
// endpoint) to actually receive submissions, then remove this preventDefault block.
const form = document.getElementById('form');
if (form) {
  form.addEventListener('submit', (e) => {
    const endpointSet = form.getAttribute('action') && form.getAttribute('action') !== '#';
    if (endpointSet) return; // let it POST to the real endpoint
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const ok = form.querySelector('.form__ok');
    if (ok) ok.hidden = false;
    form.querySelectorAll('input, select, button').forEach((el) => (el.disabled = true));
  });
}

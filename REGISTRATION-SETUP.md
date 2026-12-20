# Registration flow, how it works & how to go live

The registration process lives on **`register.html`** (styled in `styles.css`, logic in `register.js`).
All "Apply" buttons across the site now point to this page.

## What happens when someone applies
1. They fill in the application form (name, email, WhatsApp, location, status, track, cohort, motivation, consent).
2. On submit, the app:
   - validates all required fields,
   - **saves the application in the browser's localStorage** (a safety net so nothing is lost),
   - **POSTs to your form endpoint** if you set one (see below),
   - shows a **success screen** with the next steps and a **"Join the WhatsApp community"** button.

Out of the box (no setup), applications are saved locally and the success screen shows, good for testing.
To actually *receive* applications, do at least one of the two options below.

## Go live, set these in `register.js` (top of the file)

```js
const FORMSPREE_ENDPOINT   = "";   // receive applications by email
const WHATSAPP_NUMBER      = "";   // let applicants send details to your WhatsApp
const WHATSAPP_COMMUNITY_URL = ""; // the "Join the community" button after applying
```

### Option A, Formspree (receive applications by email)  ⭐ recommended
1. Create a free account at <https://formspree.io>.
2. Make a new form; copy its endpoint, e.g. `https://formspree.io/f/abcdwxyz`.
3. Paste it as `FORMSPREE_ENDPOINT`.
Applications now arrive in your email (and Formspree dashboard). Getform works the same way.

### Option B, WhatsApp (zero backend, matches the lean phase-3 plan)
1. Set `WHATSAPP_NUMBER` to your number in international format, digits only (e.g. `2348012345678`).
2. Set `WHATSAPP_COMMUNITY_URL` to your WhatsApp group/community invite link.
After applying, the applicant sees a button to send their details straight to your WhatsApp,
and a button to join the community. No server required.

You can use **both** A and B together.

## Exporting applications saved in the browser
Applications are stored under the key `ow_academy_applications`. To pull them as CSV, open the
browser console on the site and run the snippet in `scripts/export-applications.js` (see that file),
or just rely on Formspree once Option A is set. This local store is a fallback, not a real database -
phase 4 (participant management) will replace it with a proper central record.

## Later: LMS / database
When learner numbers justify it, swap the submission target for a real backend
(e.g. Supabase, which the main Publishing House site already uses) by changing the
`fetch(...)` call in `register.js`. Until then, Formspree + WhatsApp is the lean, working setup.

# Participant management, how it works

**`admin.html`** is your central participant record: registrations, cohorts, attendance,
assignments, skills and project readiness, in one place. It's a **private admin tool**
(`noindex`) and is **not linked from the public site**. Bookmark the URL, e.g.
`https://your-domain.com/admin.html`, and set an admin code (below).

> **Where the data lives:** everything is stored in **your browser's localStorage**, it never
> leaves your machine, so there's no server and no privacy exposure. The trade-off: the record
> lives in the browser you use. **Export regularly** (CSV/JSON) to back it up, and import the file
> on another device to move it. When you outgrow this, the exports drop straight into a real
> database (e.g. Supabase, like the main Publishing House site).

## Daily workflow
1. **Import applications**, pulls in everyone who applied on `register.html` (it reads the same
   local store). New sign-ups come in as status *Applied*; duplicates (same email) are skipped.
2. **Enroll & assign cohorts**, open a participant, set their **cohort** (e.g. "Cohort 1") and
   **status** (Applied → Enrolled → Active → Completed / Withdrawn).
3. **Track each week**, tick the **Attendance** and **Assignments** week boxes (1-8) as the cohort
   progresses. The table shows a progress bar and an x/8 count.
4. **Skills & readiness**, add skills (comma-separated) and set **Project readiness**
   (Not ready / Developing / Ready). Hit **Suggest ✨** to auto-set readiness from attendance +
   assignment counts, then adjust.
5. **Filter & find**, search by name/email/WhatsApp, or filter by cohort, status or readiness.
6. **Export**, CSV (for spreadsheets) or JSON (a full backup you can re-import).

## Set an admin code (recommended)
Open `admin.js` and set:
```js
const ADMIN_CODE = "OWADMIN2026"; // choose your own
```
This asks for the code before the page opens. It's a convenience gate, **not real security**
(the code is readable in the page source), fine for keeping casual visitors out. Real accounts
come with the LMS/database step.

## Stats at the top
- **Participants**, total records
- **Enrolled / active**, currently in a cohort
- **Ready for projects**, readiness = Ready (your pipeline for client work)
- **Avg attendance**, across everyone, all 8 weeks

## Moving to a real database later
The JSON export is already a clean records array. When cohort volume justifies it, load those
records into Supabase (or similar) and point the admin page at it instead of localStorage -
the data model (cohorts, attendance[8], assignments[8], skills, readiness) carries over directly.

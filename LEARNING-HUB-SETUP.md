# Learning Hub, how it works & how to run it

**`hub.html`** is the organised home for an enrolled cohort. It follows the lean phase-3 model:
**WhatsApp community + weekly Zoom/Google Meet classes + organised lesson materials**, no heavy
LMS yet. When cohorts grow, this same page becomes the front door to a real learning platform.

It's linked from the footer ("Learning Hub") and is marked `noindex` so it stays out of search -
share the link with enrolled learners (e.g. pinned in the WhatsApp community).

## What's on the page
- **Quick access**, WhatsApp community, live sessions, lesson materials, "ask an instructor".
- **Live session schedule**, one row per week with the day/time and a "Join session" link.
- **Lesson materials**, one card per week: recording, resources/slides, and the assignment (with a submit link).
- Everything shows a friendly **"coming soon"** state until you add the link, so the page is never broken.

## Set it up, edit the top of `hub.js`

```js
const HUB = {
  whatsappCommunity:  "",  // your WhatsApp group invite link
  instructorWhatsApp: "",  // instructor number, digits only e.g. "2348012345678"
  accessCode:         "",  // optional soft gate, e.g. "OW2026" (convenience, NOT real security)
  defaultMeetingUrl:  "",  // optional recurring Zoom/Meet room used when a week has no link
};
```

Then fill in each week in the `WEEKS` array as it approaches:

```js
{ week: 1, module: "Introduction to book publishing", assignment: "Develop a book concept",
  day: "Saturday", time: "5:00 PM WAT",
  meetUrl: "https://meet.google.com/xxx-xxxx-xxx",   // live class link
  recordingUrl: "https://drive.google.com/...",       // after the class
  resourcesUrl: "https://drive.google.com/...",       // slides / handouts
  submitUrl: "https://forms.gle/..." },               // assignment submission (Google Form, etc.)
```

Tips for a zero-cost lean setup:
- **Live classes:** Google Meet or Zoom, paste the link into `meetUrl` (or set one recurring room in `defaultMeetingUrl`).
- **Recordings & resources:** a Google Drive folder per week, paste the share links.
- **Assignment submission:** a Google Form per assignment, paste its link into `submitUrl`.
- **Community:** one WhatsApp group to start; graduate to WhatsApp Community (with sub-groups) as you grow.

## Access code (optional)
Set `accessCode` to require a code before the hub shows. It's a light convenience gate (held in the
browser for the session), **not real security**, anyone with the page source can read it. Use it to
keep casual visitors out; rely on real accounts only once you move to a proper LMS.

## When to graduate to an LMS
Introduce a real LMS (e.g. a hosted platform, or Supabase-backed custom portal like the main site)
once cohort size and content make manual updates painful, typically when you're running multiple
concurrent cohorts. Until then, this hub + Google tools + WhatsApp is the right, lean setup.

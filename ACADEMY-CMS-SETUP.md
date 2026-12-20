# OW Academy, CMS / backend setup (one-time, ~15 minutes)

This connects the Academy site to a free **Supabase** backend so you can **log in and manage the
weekly Zoom links, video-lesson links, resources and assignments** (no code), and keep your
**applications and participant records** in a real database reachable from any device.

> Until you do this, everything still works in **static mode**, the hub shows the built-in 8-week
> schedule, registration saves locally, and the admin uses the browser store. Nothing breaks.

## How video & live classes actually work (important)
- **Live classes:** you create the meeting in **Zoom / Google Meet**, copy the join link, and paste it
  into the week's **"Live Zoom / Meet link"** in the Content CMS. The site never runs the call itself.
- **Video lessons:** you upload the video to **YouTube (Unlisted)**, **Vimeo**, or **Google Drive**,
  then paste the **link** into the week's **"Video / recording link"**. You never upload the video file
  into the site or the database, only the link. (This is how every LMS works.)

## 1. Create a free Supabase project
1. Go to **https://supabase.com** → **Start your project** → sign up (free).
2. **New project** → Name `ow-academy`, generate & save the DB password, pick the nearest region → **Create**. Wait ~2 min.

## 2. Create the tables
1. Open **SQL Editor → New query**.
2. Open **`supabase/schema.sql`** from this folder, copy **all** of it, paste it in, and click **Run**.
   You should see *"Success"*. This creates the settings, weeks (seeded with your 8-week curriculum),
   applications and participants tables, plus the security rules.

## 3. Create your admin login
1. **Authentication → Users → Add user → Create new user.**
   - Email: your email · Password: a strong one (**this is your admin password**) · tick **Auto Confirm User** → Create.
2. **Turn off public sign-ups:** Authentication → Sign In / Providers → Email → turn **"Allow new users to sign up"** OFF → Save.
   (Now only you can log in, and only a logged-in user can change content or see participants.)

## 4. Connect the site
1. Supabase → **Project Settings → API**. Copy the **Project URL** and the **anon public** key.
2. Open **`supabase-config.js`** and paste them:
   ```js
   window.OW_SUPABASE = {
     url: "https://abcdxyz.supabase.co",
     anonKey: "eyJhbGciOi...your anon key...",
   };
   ```
3. Reload the site. That's it, you're on the backend.

## 5. Day-to-day
- **Manage lessons:** open **`content.html`** (linked as "Content" from the Admin/Operations pages) →
  log in → paste each week's Zoom link, video link, resources link and assignment link → **Save**.
  The Learning Hub updates live for students.
- **Applications:** sign-ups from `register.html` now land in the **applications** table automatically.
- **Participants:** open **`admin.html`** → log in → **Import applications** pulls them in; manage cohorts,
  attendance, assignments, skills and readiness. Records live in the database, reachable from any device.

## Which pages use the backend
| Page | Public? | Uses backend for |
|------|---------|------------------|
| `index.html` | ✅ public |, (static marketing site) |
| `register.html` | ✅ public | saves applications |
| `hub.html` | 🔗 shared with learners | reads schedule, links & materials |
| `content.html` | 🔒 admin login | edit weeks & settings |
| `admin.html` | 🔒 admin login | participants (+ import applications) |
| `ops.html` | 🔒 internal |, (reference) |

## Costs
Supabase's free tier is ample for this (the data is tiny, text and links, **not** videos).
Videos live on YouTube/Vimeo/Drive for free, so you won't hit storage or bandwidth limits.

## Security notes
- The **anon key is safe to ship** in the browser, the database's Row Level Security (from `schema.sql`)
  is what protects your data: the public can only read the schedule and submit an application; everything
  else needs your login.
- Keep public sign-ups **off** (step 3.2) so nobody else can create an account.

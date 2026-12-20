# Go Live — connect the full system (one-time, ~10 minutes)

Everything on the site is already built: the application form, your admin dashboard,
the participant Learning Hub, and the Content CMS. To turn it all on, we connect one
free backend called **Supabase**. You do the 4 short steps below once; Claude does the
wiring and testing.

You only need to create the free account yourself (Claude can't create accounts for you).

---

## Step 1 — Create your free Supabase project (~3 min)

1. Go to **https://supabase.com** and click **Start your project** → sign in with Google
   (or email). It's free.
2. Click **New project**.
   - **Name:** `OW Academy`
   - **Database Password:** click **Generate a password**, then **save it somewhere safe**
     (you won't need it day-to-day, but keep it).
   - **Region:** choose the one closest to Nigeria (e.g. *West EU (London)*).
3. Click **Create new project** and wait ~2 minutes while it sets up.

---

## Step 2 — Create the database tables (~1 min)

1. In the left sidebar, click **SQL Editor** → **New query**.
2. Copy **all** of the code block below, paste it into the editor, and click **Run**.
   You should see "Success. No rows returned." That's correct.

```sql
-- OW Digital Publishing Academy — database setup. Run once.

create table if not exists academy_settings (
  id int primary key default 1,
  whatsapp_community text default '',
  instructor_whatsapp text default '',
  default_meeting_url text default '',
  updated_at timestamptz default now(),
  constraint academy_settings_single_row check (id = 1)
);
insert into academy_settings (id) values (1) on conflict (id) do nothing;

create table if not exists academy_weeks (
  week int primary key check (week between 1 and 8),
  module text default '', assignment text default '',
  day text default '', time text default '',
  meet_url text default '', recording_url text default '',
  resources_url text default '', submit_url text default '',
  updated_at timestamptz default now()
);
insert into academy_weeks (week, module, assignment) values
  (1, 'Introduction to book publishing',    'Develop a book concept'),
  (2, 'AI-assisted writing & ghostwriting', 'Create a manuscript sample'),
  (3, 'Editing & proofreading',             'Edit a sample manuscript'),
  (4, 'Book cover design',                  'Design a book cover'),
  (5, 'Interior formatting',                'Format sample book pages'),
  (6, 'ISBN & publishing requirements',     'Prepare a publishing checklist'),
  (7, 'KDP & IngramSpark',                  'Complete a publishing simulation'),
  (8, 'Marketing & client acquisition',     'Build a publishing service portfolio')
on conflict (week) do nothing;

create table if not exists academy_applications (
  id uuid primary key default gen_random_uuid(),
  fullname text, email text, whatsapp text, location text,
  status text, track text, cohort text, motivation text, referral text,
  consent boolean default false, created_at timestamptz default now()
);

create table if not exists academy_participants (
  id uuid primary key default gen_random_uuid(),
  fullname text, email text, whatsapp text, location text,
  track text, cohort text, status text default 'Applied',
  attendance jsonb default '[]'::jsonb, assignments jsonb default '[]'::jsonb,
  skills jsonb default '[]'::jsonb, readiness text default 'Not ready',
  notes text default '', source text default 'manual',
  created_at timestamptz default now(), updated_at timestamptz default now()
);

alter table academy_settings     enable row level security;
alter table academy_weeks        enable row level security;
alter table academy_applications enable row level security;
alter table academy_participants enable row level security;

drop policy if exists settings_read  on academy_settings;
drop policy if exists settings_write on academy_settings;
create policy settings_read  on academy_settings for select using (true);
create policy settings_write on academy_settings for all
  using (auth.uid() is not null) with check (auth.uid() is not null);

drop policy if exists weeks_read  on academy_weeks;
drop policy if exists weeks_write on academy_weeks;
create policy weeks_read  on academy_weeks for select using (true);
create policy weeks_write on academy_weeks for all
  using (auth.uid() is not null) with check (auth.uid() is not null);

drop policy if exists apps_insert on academy_applications;
drop policy if exists apps_admin  on academy_applications;
create policy apps_insert on academy_applications for insert with check (true);
create policy apps_admin  on academy_applications for all
  using (auth.uid() is not null) with check (auth.uid() is not null);

drop policy if exists participants_admin on academy_participants;
create policy participants_admin on academy_participants for all
  using (auth.uid() is not null) with check (auth.uid() is not null);
```

---

## Step 3 — Create your admin login (~1 min)

This is the email + password **you** will use to log into the admin dashboard.

1. In the left sidebar, click **Authentication** → **Users** → **Add user** → **Create new user**.
2. Enter **your email** and a **password you choose** (write it down).
3. Turn ON **"Auto Confirm User"** (so you can log in immediately without a confirmation email).
4. Click **Create user**.

---

## Step 4 — Send Claude your two keys (~1 min)

1. In the left sidebar, click **Project Settings** (gear icon) → **API**.
2. Copy these **two** values and paste them to Claude in the chat:
   - **Project URL** — looks like `https://abcd1234.supabase.co`
   - **anon public** key — a long text key labelled `anon` / `public`

> These two are **safe to share and safe to put in the website** — they're the public keys,
> protected by the security rules we just set up. Do **not** share the "service_role" key or
> your database password.

Once you send those two, Claude pastes them into `supabase-config.js`, and the whole system
goes live. Then: an application on the form appears in your admin dashboard, you log in with
the email/password from Step 3, and the CMS feeds the Learning Hub.

-- ===========================================================================
-- OW Digital Publishing Academy — Supabase schema
-- Run this ONCE in Supabase → SQL Editor → New query → paste all → Run.
-- Creates: settings, weeks (seeded), applications, participants + security rules.
-- ===========================================================================

-- ---------- SETTINGS (single row: community + instructor + default meeting) ----------
create table if not exists academy_settings (
  id                   int primary key default 1,
  whatsapp_community   text default '',
  instructor_whatsapp  text default '',
  default_meeting_url  text default '',
  updated_at           timestamptz default now(),
  constraint academy_settings_single_row check (id = 1)
);
insert into academy_settings (id) values (1) on conflict (id) do nothing;

-- ---------- WEEKS (the 8-week schedule + materials) ----------
create table if not exists academy_weeks (
  week          int primary key check (week between 1 and 8),
  module        text default '',
  assignment    text default '',
  day           text default '',
  time          text default '',
  meet_url      text default '',   -- live Zoom/Google Meet link
  recording_url text default '',   -- video lesson link (YouTube unlisted / Vimeo / Drive)
  resources_url text default '',   -- slides / handouts link
  submit_url    text default '',   -- assignment submission link (Google Form, etc.)
  updated_at    timestamptz default now()
);

insert into academy_weeks (week, module, assignment) values
  (1, 'Introduction to book publishing',      'Develop a book concept'),
  (2, 'AI-assisted writing & ghostwriting',   'Create a manuscript sample'),
  (3, 'Editing & proofreading',               'Edit a sample manuscript'),
  (4, 'Book cover design',                    'Design a book cover'),
  (5, 'Interior formatting',                  'Format sample book pages'),
  (6, 'ISBN & publishing requirements',       'Prepare a publishing checklist'),
  (7, 'KDP & IngramSpark',                    'Complete a publishing simulation'),
  (8, 'Marketing & client acquisition',       'Build a publishing service portfolio')
on conflict (week) do nothing;

-- ---------- APPLICATIONS (from the public registration form) ----------
create table if not exists academy_applications (
  id         uuid primary key default gen_random_uuid(),
  fullname   text,
  email      text,
  whatsapp   text,
  location   text,
  status     text,          -- the applicant's current status (Student/Graduate/…)
  track      text,
  cohort     text,
  motivation text,
  referral   text,
  consent    boolean default false,
  created_at timestamptz default now()
);

-- ---------- PARTICIPANTS (the central enrolled record) ----------
create table if not exists academy_participants (
  id          uuid primary key default gen_random_uuid(),
  fullname    text,
  email       text,
  whatsapp    text,
  location    text,
  track       text,
  cohort      text,
  status      text default 'Applied',
  attendance  jsonb default '[]'::jsonb,   -- array of 8 booleans
  assignments jsonb default '[]'::jsonb,   -- array of 8 booleans
  skills      jsonb default '[]'::jsonb,   -- array of strings
  readiness   text default 'Not ready',
  notes       text default '',
  source      text default 'manual',
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- ===========================================================================
-- ROW LEVEL SECURITY
--  - Public (anon) may: READ settings & weeks (so the hub shows the schedule),
--    and INSERT applications (so people can apply). Nothing else.
--  - A logged-in admin may do everything.
-- ===========================================================================
alter table academy_settings     enable row level security;
alter table academy_weeks        enable row level security;
alter table academy_applications enable row level security;
alter table academy_participants enable row level security;

-- SETTINGS: anyone can read; only logged-in can change
drop policy if exists settings_read  on academy_settings;
drop policy if exists settings_write on academy_settings;
create policy settings_read  on academy_settings for select using (true);
create policy settings_write on academy_settings for all
  using (auth.uid() is not null) with check (auth.uid() is not null);

-- WEEKS: anyone can read; only logged-in can change
drop policy if exists weeks_read  on academy_weeks;
drop policy if exists weeks_write on academy_weeks;
create policy weeks_read  on academy_weeks for select using (true);
create policy weeks_write on academy_weeks for all
  using (auth.uid() is not null) with check (auth.uid() is not null);

-- APPLICATIONS: anyone can submit (insert); only logged-in can read/manage
drop policy if exists apps_insert on academy_applications;
drop policy if exists apps_admin  on academy_applications;
create policy apps_insert on academy_applications for insert with check (true);
create policy apps_admin  on academy_applications for all
  using (auth.uid() is not null) with check (auth.uid() is not null);

-- PARTICIPANTS: logged-in admin only
drop policy if exists participants_admin on academy_participants;
create policy participants_admin on academy_participants for all
  using (auth.uid() is not null) with check (auth.uid() is not null);

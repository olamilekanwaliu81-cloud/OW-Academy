# Email setup — notify you on sign-ups + email accepted participants

This connects **Resend** (a free, reliable email service) so that:
- **You** get an email at `hello@owpublishiing.com` every time someone registers.
- **Each participant** you approve gets an acceptance email with their Learning Hub link.

Emails are sent **from** `hello@owpublishiing.com`. The website code is already wired — you
just do the 4 account/setup steps below. **Never share your Resend API key with anyone (including
in chat); you'll paste it directly into Supabase.**

---

## Step 1 — Create a free Resend account (~2 min)
1. Go to **https://resend.com** → **Sign up** (free: 3,000 emails/month, 100/day).
2. Verify your email and log in.

---

## Step 2 — Add & verify your domain `owpublishiing.com` (~10 min + DNS wait)
This is what lets your emails reach inboxes instead of spam.
1. In Resend: **Domains** → **Add Domain** → type `owpublishiing.com` → **Add**.
2. Resend shows you a list of **DNS records** (a few `TXT`/`MX`/`CNAME` rows for SPF & DKIM).
3. Log in to wherever `owpublishiing.com`'s DNS is managed (your domain registrar — e.g. Namecheap,
   GoDaddy, Cloudflare), open its **DNS settings**, and **add each record exactly as Resend shows**
   (name/host + type + value).
4. Back in Resend, click **Verify**. It can take a few minutes to a couple of hours for DNS to
   propagate. When all rows show green/verified, you're done.

> If you're unsure who manages your DNS, tell me your registrar and I'll give you exact instructions.

---

## Step 3 — Create your Resend API key (~1 min)
1. In Resend: **API Keys** → **Create API Key** → name it `OW Academy` → **Sending access**.
2. **Copy the key** (starts with `re_…`). Keep it safe — you'll paste it into Supabase in Step 4.
   Do **not** send it to me or put it in the website code.

---

## Step 4 — Deploy the email function to Supabase + add the key (~5 min)

**4a. Deploy the function**
1. In your Supabase project: **Edge Functions** (left sidebar) → **Deploy a new function**
   (or **Create a new function**).
2. Name it exactly: **`send-mail`**
3. Delete the sample code and **paste the entire contents of**
   `supabase/functions/send-mail/index.ts` (in your project). → **Deploy**.

   *(No CLI? The dashboard editor works. If you prefer the CLI and have it installed:
   `supabase functions deploy send-mail`.)*

**4b. Add your Resend key as a secret**
1. Still in **Edge Functions** → open **Secrets** (also under Project Settings → Edge Functions).
2. Add a secret:
   - **Name:** `RESEND_API_KEY`  → **Value:** your `re_…` key from Step 3.
3. *(Optional, after your site is deployed)* add another secret:
   - **Name:** `SITE_URL` → **Value:** your live site address (e.g. `https://ow-academy.vercel.app`).
   This is a fallback for the Hub link inside acceptance emails.

---

## Step 5 — Test it
- **Registration alert:** submit a test application on your live (or local) registration form →
  you should get an email at `hello@owpublishiing.com` within a minute.
- **Acceptance email:** in the admin dashboard, approve a submission that has a **real email you
  control** → that address should receive the "You're accepted" email with the Hub link.

If an email doesn't arrive: Supabase → **Edge Functions → send-mail → Logs** shows exactly what
happened (e.g. "domain not verified" or "RESEND_API_KEY not set"). Send me what it says and I'll
sort it.

---

### What's already done for you (in the website code)
- `supabase/functions/send-mail/index.ts` — the email sender (admin alert + acceptance email).
- `db.js` — `OWDB.sendMail(...)` helper.
- `register.js` — calls it on every new application (emails you).
- `admin.js` — calls it when you **Approve** someone (emails the participant).

If the function isn't deployed yet, nothing breaks — the site just skips the email quietly.

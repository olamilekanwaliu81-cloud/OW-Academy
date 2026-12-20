# OW Digital Publishing Academy, Landing Page

Static landing page for OW Digital Publishing Academy (by OW Publishing House).
No build step, no dependencies, plain HTML, CSS, and vanilla JS.

> This `site/` folder is the **canonical** version. (`../Figma site/` is kept only as a backup.)

## Files
```
site/
├── index.html        # the page, 9 sections, matches the approved wireframe
├── styles.css        # brand system + responsive layout + animations
├── script.js         # scroll reveal, mobile menu, form handling
├── favicon.svg       # OW mark (gold on navy)
├── assets/
│   ├── hero.png      # hero image
│   └── og-image.jpg  # social-share preview (1.9:1)
└── README.md
```

## Page sections (in order)
1. Hero
2. Why this academy (problem · opportunity · philosophy)
3. What you'll learn (Book Publishing + Digital Skills tracks)
4. How it works (Register → Train → Assignments → Portfolio → Client work)
5. Who can participate
6. What makes us different (+ illustrative testimonials)
7. Entrepreneurship pathway (incl. optional Mira International)
8. FAQ
9. Registration (application form)

## Run locally
```bash
cd site
python3 -m http.server 8137
# visit http://127.0.0.1:8137
```

## Deploy (pick one, all free)
- **Vercel**, `cd site && npx vercel`
- **Netlify**, drag the `site` folder onto https://app.netlify.com/drop
- **GitHub Pages**, push, then Settings → Pages → branch, folder `/site` (or move contents to root)

After deploying, open `index.html` and replace `https://your-domain.com` in the
canonical / Open Graph / Twitter tags with your live URL so link previews work.

## Receiving applications
The form shows a client-side confirmation by default. To collect real submissions,
set the form's `action` to a free endpoint (Formspree / Getform) or your future
LMS enrolment endpoint:
```html
<form id="form" action="https://formspree.io/f/your-id" method="post">
```
`script.js` auto-detects a real endpoint and lets the POST through.

## Before launch, content to finalize
- **Testimonials** are labeled *"Illustrative example"*, replace with real student quotes.
- **Footer links** (About, Contact, Careers, Privacy, Terms) are placeholders, point them at real pages.
- Keep the **earnings disclaimer** in the footer.

## Brand
Navy `#0B1E3B` · Gold `#C8A24B` · Cream `#F7F3EA` · Text `#121826` · Font: Inter

# OW Digital Publishing Academy — Landing Page

Static landing page for OW Digital Publishing Academy (by OW Publishing House).
No build step, no dependencies — plain HTML, CSS, and vanilla JS.

## Files
```
site/
├── index.html      # the page (all sections)
├── styles.css      # brand system + responsive layout + animations
├── script.js       # scroll reveal, mobile menu, form handling
├── assets/
│   └── hero.png     # hero image (exported from Figma)
└── README.md
```

## Run locally
Just open `index.html` in a browser. Or serve it:
```bash
cd site
python3 -m http.server 8080
# visit http://localhost:8080
```

## Deploy (pick one — all free)

**Vercel**
```bash
npm i -g vercel
cd site
vercel          # follow prompts; it auto-detects a static site
```

**Netlify** — drag the `site` folder onto https://app.netlify.com/drop, or:
```bash
npm i -g netlify-cli
cd site
netlify deploy --prod
```

**GitHub Pages** — push the repo, then in GitHub: Settings → Pages → Branch `main`,
folder `/ (root)` if `index.html` is at the repo root, or move the contents of `site/` to the root first.

## Receiving form submissions
The application form shows a client-side confirmation by default. To collect real
submissions, create a free form endpoint (e.g. **Formspree** or **Getform**) and set it as
the form's `action` in `index.html`:
```html
<form id="form" action="https://formspree.io/f/your-id" method="post">
```
Then remove the `preventDefault` fallback note in `script.js` (it auto-detects a real endpoint).

## Before launch — content to finalize
- **Testimonials** are labeled *"Illustrative example"* — replace with real student quotes/photos.
- **Footer links** (About, Contact, Careers, Privacy, Terms) are placeholders — point them at real pages.
- Keep the **earnings disclaimer** in the footer.

## Brand
Navy `#0B1E3B` · Gold `#C8A24B` · Cream `#F7F3EA` · Text `#121826` · Font: Inter

# Kelvin Njoro Owino — Portfolio

Vue 3 + Vite, deployed on Netlify: https://principalkelvo.netlify.app/

## Updating the site

All content lives in one place:

```
src/content/
├── site.json            ← every text, link, project card, testimonial, SEO tag
├── site.schema.json     ← rules for site.json (VS Code uses it for autocomplete + errors)
├── projects/<id>.json   ← one project page each, shown at /projects/<id>
├── project.schema.json  ← rules for the project pages
└── images/
    ├── profile/         hero photos         → resized to 1000px tall, WebP
    ├── projects/        card screenshots    → resized to 760px wide, WebP
    ├── projects/<id>/   project page images → resized to 1400px wide, WebP
    ├── testimonials/    client avatars      → cropped to 160×160, WebP
    └── icons/           small UI icons      → used as-is
```

Edit `site.json`, commit, push — Netlify rebuilds. Image paths in `site.json` are
relative to `images/` (e.g. `"projects/my-app.png"`).

**Add a project:** drop the screenshot into `images/projects/` (any size, PNG/JPG
is fine — it's optimised at build time), then add an entry at the top of
`projects.items`:

```json
{
  "id": "my-app",
  "name": "My App",
  "image": "projects/my-app.png",
  "description": "One short line: what it is (max 120 characters).",
  "demo": "https://my-app.example.com",
  "design": "https://figma.com/..."
}
```

`demo` and `design` are optional; their buttons only show when set.

**Give it a page:** create `src/content/projects/my-app.json` (the file name is the
card's `id`). The card then gets a "Read more" button that opens `/projects/my-app`:

```json
{
  "$schema": "../project.schema.json",
  "category": "E-commerce · fashion retail",
  "status": "Live at my-app.example.com · I maintain it",
  "tagline": "One sentence: what it is and who it's for (also the Google snippet).",
  "metrics": [{ "value": "120+", "label": "products online" }],
  "facts": [{ "label": "Role", "value": "Full-stack developer" }],
  "tags": ["Next.js", "MongoDB"],
  "intro": ["Opening paragraph."],
  "sections": [
    { "title": "The challenge", "text": ["..."] },
    { "title": "What I built", "points": ["...", "..."] },
    { "title": "Results", "text": ["..."] }
  ],
  "gallery": [{ "image": "projects/my-app/home.png", "caption": "Home page." }]
}
```

The page reads top to bottom the way a client or recruiter scans: what it is and
whether it's live, headline numbers, a big cover (the first `gallery` image), the
story with an "At a glance" panel, more screens, then "Let's talk / Download CV".
Use real numbers only in `metrics`, and leave `status` out if the project isn't live.

Hover over any field in VS Code (or see `project.schema.json`) for what it does.

**Add more images to a project:** drop them into `images/projects/<id>/` and add a
`gallery` entry for each, in the order you want them shown. Blur customer names,
phone numbers and real sales figures before adding a screenshot. Page text and
images only load when someone opens that page, so the home page stays fast.

**Update the CV:** edit `cv/cv.html`, then run `npm run cv` to regenerate
`public/kelvin-njoro-owino-cv.pdf` (the "Download CV" file) and commit both. It's
the public version: no phone number or address. Keep the private copy out of git.

The skill logos on the rings are hand-placed, so they live in the code
(`src/components/skills.vue` + `src/assets/socialIcons/`) rather than in `site.json`;
the skills section's text and button are in `site.json` as usual.

**Other things you can change in `site.json`:**
- **Tab title and Google snippet:** the `meta` section.
- **Hero photo and social links:** the `hero` section.
- **Testimonials:** the `testimonials` list. Set it to `[]` to hide the carousel.

Hover over any key in VS Code for a description of what it controls.

### Search engines and AI assistants (SEO / AEO)

`npm run build` prerenders every page to real HTML (`scripts/prerender.mjs`), so
Google, link previews and AI assistants that don't run JavaScript (ChatGPT, Claude,
Perplexity) all see the content. It also generates, from the same content files:

- per-page title, description, canonical URL, Open Graph / Twitter tags
- link-preview images: `public/og/home.jpg` for the home page, and one per project
  (`/og/projects/<id>.jpg`, cropped from its cover)
- structured data (JSON-LD): Person, WebSite, ProfilePage, and a CreativeWork +
  breadcrumbs for each project
- `sitemap.xml` (with images), `robots.txt` (AI crawlers allowed),
  `llms.txt` and `llms-full.txt` (a plain-text summary for AI assistants)

What AI assistants say about you comes mostly from `person.summary` in `site.json`
and each project's `tagline` and `intro`: keep them factual and specific.

After deploying, submit `https://principalkelvo.netlify.app/sitemap.xml` in Google
Search Console (Sitemaps) once.

### Safety net

`npm run build` fails, naming the exact field, if `site.json` or a project page:
- breaks the schema (a typo'd key, a missing required field, a bad URL), or
- points at an image that doesn't exist, or
- (project pages) has a file name that doesn't match any card's `id`.

So a mistake can't reach the live site — Netlify keeps serving the last good deploy.

## Development

```sh
npm install
npm run dev      # http://localhost:5173, reloads on every save (site.json included)
npm run build    # production build + prerendered pages into dist/
npm run preview  # serve the production build
```

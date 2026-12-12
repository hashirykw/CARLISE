# Carlise: B2B website

Trade website for **Carlise (Guangdong Carlise Automotive Technology Co., Ltd.)**, the Qingyuan maker of PPF, colour PPF, vinyl wrap, window tint and architectural film. Designed and developed by **Nexlyr Solutions**.

Live: https://carlise.nexlyr.solutions

Version 2 is a full B2B redesign for distributors, installer networks, private label brands and building contractors: spec sheets, order terms, private label process, distribution programme and a quote request form. Static site, no framework, no server.

## Versions

The site carries both designs, with a **V1 / V2 switch** in the header of every page:

- **V2 (root, `/`)**: the B2B redesign below. This is the live, indexed site.
- **V1 (`/v1/`)**: the original concept with the 3D hero, scroll story and Wrap Studio, kept as a frozen snapshot. Its pages are `noindex` and point their canonical at the V2 equivalents, so Google only ranks V2. V1 has its own `css/`, `js/` (three.js bundle, Draco decoder, Lenis), `models/`, `fonts/` and `og/` inside `v1/`, and shares `img/` and `vid/` with V2.

The switch links each page to its counterpart (Films to Films, Private label to OEM / ODM, and so on); pages without a counterpart go to the other version's home.

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Home: trade terms ledger, buyer-type tabs, film line index, QC and lab tests, private label, markets map, freight and documents, FAQ, price-list request |
| `products.html` | Specification sheets for all five film lines, comparison table, stock colour PPF |
| `oem-odm.html` | Private label: process, what can be customised, MOQ / lead time / warranty table, freight, documents, packing, buyer FAQ |
| `distributors.html` | Distribution programme: what distributors get, how partnerships start, markets |
| `about.html` | Factory and QC: lines, three QC checkpoints, lab and partner films, trade show, visits |
| `contact.html` | Quote request form (prefills from links such as `contact.html?topic=oem&film=tint`) |
| `404.html` | Not-found page |

Every page has the Nexlyr credit bar, a light / dark theme button, cookie consent (analytics only load after consent) and the Carlise assistant.

The Wrap Studio now lives at `v1/wrap-studio.html`; the old root link `/wrap-studio.html` redirects to V2's colour PPF section (`vercel.json`).

## Editing

V2: edit the files in `src/pages/`, then run `node src/build.mjs`. V1 pages are static: edit `v1/*.html` directly. V1's 3D (hero story, Wrap Studio, roll) lives in `v1/src/`; after changing it run `npm install` once, then `npm run build:v1` to rebuild `v1/js/3d/`. Header, footer, assistant, cookie bar, the price-list band and the markets map live once in `src/build.mjs`, so a change there updates every page. You can also edit the built `.html` files directly; the next build overwrites them.

**Settings** (top of `js/site.js`, in `CONFIG`):
- `email`, `phone`: used by the assistant and the quote form
- `formEndpoint`: paste a Formspree / Getform URL to receive quote requests directly. Left empty, the form opens the visitor's email app with everything filled in.
- `gaId`: Google Analytics ID (loaded only after cookie consent)

**Assistant answers:** the `KB` list in `js/site.js`.

**Design tokens:** colours, type, spacing and motion are CSS variables at the top of `css/site.css`. Carlise red is `--color-accent`.

## Content rules

Every figure on the site comes from Carlise's own material (carliseppf.com, their FAQ and OEM pages, catalogue and trade show posters). Typical MOQ, lead time and warranty ranges are labelled as typical and confirmed on the proforma invoice. Studio renders are labelled as illustrations.

## Assets

- `img/`: stills from Carlise's own videos, logos, roll renders
- `vid/`: short muted loops (lab tests, packing, partner visit, booth)
- `og/`: 1200 × 630 share images, one per page
- `fonts/`: Archivo (variable width) and IBM Plex Mono, self-hosted

## Deploying

- **Vercel:** import the repo, framework "Other", no build command, output directory `.`. Domain `carlise.nexlyr.solutions`.
- **GitHub Pages:** Settings → Pages → deploy from `main`, folder `/`. `CNAME` already holds the domain.

---
Designed and built by Nexlyr Solutions, Karachi. Instagram [@nexlyr.solution](https://www.instagram.com/nexlyr.solution).

# Carlise: B2B website

Trade website concept for **Carlise**, the Qingyuan maker of PPF, colour PPF, vinyl wrap, window tint and architectural film. Designed and developed by **Nexlyr Solutions**.

Live: https://carlise.nexlyr.solutions

## Versions

A V1 / V2 / V3 switch sits at the top of every page.

| Version | Address | What it is |
| --- | --- | --- |
| **V3** | `/` | The live site: walk through the real coating hall, factory tour, 3D film range, real installs, self-healing panel, private label studio, roll planner, tint viewer, export desk, globe and quote sheet |
| V2 | `/v2/` | The earlier trade site. `noindex`, points search engines at V3 |
| V1 | `/v1/` | The first concept with the 3D car story and Wrap Studio. `noindex`, points search engines at V3 |

All versions share `img/` and `vid/`. Old V2 addresses such as `/products.html` redirect to the matching V3 page (`vercel.json`).

## Editing V3

`npm install` once, then `npm run build` after each change. The build writes the pages, `css/`, `js/`, `sitemap.xml` and `robots.txt`.

| Edit | File |
| --- | --- |
| Film specs, MOQ, lead times, colours, FAQ, contacts | `src/data.mjs` |
| Page copy | `src/pages.mjs` |
| Shared sections, header, footer, SEO tags | `src/parts.mjs` |
| Colours, type, layout | `src/site.css` |
| 3D scenes | `src/scenes/*.js` |
| Quote sheet, theme, cookies | `src/app.js` (Google Analytics ID goes in `CONFIG.gaId`) |

`tools/` renders the share images in `og/` and the stills shown on devices without graphics acceleration.
V2: edit `v2/src/`, then `npm run build:v2`. V1: edit `v1/*.html`; its 3D source is `v1/src/` (`npm run build:v1`).

Font: Mona Sans (SIL OFL 1.1). 3D: three.js (MIT). Smooth scroll: Lenis (MIT).

## Content rules

Every figure on the site comes from Carlise's own material (carliseppf.com, their FAQ and OEM pages, catalogue and trade show posters). Typical MOQ, lead time and warranty ranges are labelled as typical and confirmed on the proforma invoice. Studio renders are labelled as illustrations.

## Deploying

- **Vercel:** import the repo, framework "Other", no build command, output directory `.`. Domain `carlise.nexlyr.solutions`.
- **GitHub Pages:** Settings → Pages → deploy from `main`, folder `/`. `CNAME` already holds the domain.

---
Designed and built by Nexlyr Solutions, Karachi. Instagram [@nexlyr.solution](https://www.instagram.com/nexlyr.solution).

## Photos

Every photo named `img/x-*.webp` comes from Carlise's own website, enlarged for modern screens. `src/scenes/hall.js` projects the coating hall photo onto the room it was taken in, so visitors can move through it. Replace these with full-size originals from Carlise when they send them.

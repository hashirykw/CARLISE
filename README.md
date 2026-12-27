# Carlise: B2B website

Trade website concept for **Carlise**, the Qingyuan maker of PPF, colour PPF, vinyl wrap, window tint and architectural film. Designed and developed by **Nexlyr Solutions**.

Live: https://carlise.nexlyr.solutions

## Versions

A V1 / V2 / V3 / V4 switch sits at the top of every page.

| Version | Address | What it is |
| --- | --- | --- |
| **V4** | `/` | The live site: Carlise black and red, film wallpaper, mega menus, search, applications, cases and support pages, on top of everything in V3 |
| V3 | `/v3/` | The light version. `noindex`. Walk through the real coating hall, factory tour, 3D film range, real installs, self-healing panel, private label studio, roll planner, tint viewer, export desk, globe and quote sheet |
| V2 | `/v2/` | The earlier trade site. `noindex`, points search engines at the live site |
| V1 | `/v1/` | The first concept with the 3D car story and Wrap Studio. `noindex`, points search engines at the live site |

All versions share `img/` and `vid/`. Old V2 addresses such as `/products.html` redirect to the matching V3 page (`vercel.json`).

## Editing V4

`npm install` once, then `npm run build` after each change. The build writes the pages, `css/`, `js/`, `sitemap.xml` and `robots.txt`.

| Edit | File |
| --- | --- |
| Film specs, MOQ, lead times, colours, FAQ, contacts | `src/data.mjs` |
| Page copy | `src/pages.mjs` |
| Shared sections, header, footer, SEO tags | `src/parts.mjs` |
| Colours, type, layout | `src/v4.css` (theme) on top of `src/site.css` (base) |
| Icons and button style | `src/icons.mjs` |
| Display font, wallpaper, share images | `tools/font.py`, `tools/wallpaper.py` (paper textures), `tools/og.mjs` |
| 3D scenes | `src/scenes/*.js` |
| Quote sheet, theme, cookies | `src/app.js` (Google Analytics ID goes in `CONFIG.gaId`) |

`tools/` renders the share images in `og/` and the stills shown on devices without graphics acceleration.
V2: edit `v2/src/`, then `npm run build:v2`. V1: edit `v1/*.html`; its 3D source is `v1/src/` (`npm run build:v1`).

Fonts: Mona Sans (SIL OFL 1.1); headings use a wide, slanted cut of it. 3D: three.js (MIT). Car model in “See your car wrapped” (`src/scenes/bay.js`): "Ferrari 458 Italia" by vicent091036, CC BY 4.0, credited on the page. `tools/car.mjs` builds the light versions in `models/` (phones load `car-m.glb`, 340 KB). Smooth scroll: Lenis (MIT).

## Content rules

Every figure on the site comes from Carlise's own material (carliseppf.com, their FAQ and OEM pages, catalogue and trade show posters). The buyer guides on `support.html` were written by Nexlyr and need Carlise’s approval. Typical MOQ, lead time and warranty ranges are labelled as typical and confirmed on the proforma invoice. Studio renders are labelled as illustrations.

## Deploying

- **Vercel:** import the repo, framework "Other", no build command, output directory `.`. Domain `carlise.nexlyr.solutions`.
- **GitHub Pages:** Settings → Pages → deploy from `main`, folder `/`. `CNAME` already holds the domain.

---
Designed and built by Nexlyr Solutions, Karachi. Instagram [@nexlyr.solution](https://www.instagram.com/nexlyr.solution).

## Photos

Every photo named `img/x-*.webp` comes from Carlise's own website, enlarged for modern screens. `src/scenes/hall.js` projects the coating hall photo onto the room it was taken in, so visitors can move through it. Replace these with full-size originals from Carlise when they send them.

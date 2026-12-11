# Carlise: Premium Car Film

Concept website for **Carlise (Guangdong Carlise Automotive Technology Co., Ltd.)**, designed and developed by **Nexlyr Solutions**.

Live: https://carlise.nexlyr.solutions

A static, multi-page site: no framework and no server needed. Upload the folder to any static host (Vercel, Netlify, GitHub Pages, cPanel) and it works.

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Home: 3D film-roll hero with colour dial, 3D PPF layer model, colour lab, 3D car, lab-test videos, swatch book, OEM steps, markets, FAQ |
| `products.html` | Full specs for PPF, colour PPF, wrap, window tint and architectural film |
| `wrap-studio.html` | 3D car configurator: colour, finish, window tint, camera views |
| `oem-odm.html` | Private label process, MOQ / lead time / warranty table, shipping, documents, FAQ |
| `about.html` | Factory, quality checks, partner videos |
| `contact.html` | Enquiry form with validation, Kitty's contact card |
| `404.html` | Not-found page |

Every page includes the Nexlyr credit bar, themed scrollbar, custom dropdowns, cookie consent (analytics only load after consent), a labelled Dark / Light theme switch, and the Carlise assistant chatbot.

## Editing

**Simple text and image changes:** edit the files in `src/pages/`, then run the page build (below). Header, footer, chatbot and cookie bar live once, in `src/build.mjs`, so a change there updates every page.

You can also edit the generated `.html` files directly. Just remember that the next `npm run build:pages` overwrites them from `src/pages/`.

**Settings** (top of `js/site.js`, in `CONFIG`):
- `email`, `phone`: contact details used by the chatbot and forms
- `formEndpoint`: paste a Formspree / Getform URL to receive form posts directly. Left empty, the form opens the visitor's email app with everything filled in.
- `gaId`: Google Analytics ID (loaded only after cookie consent)

**Colours:** the `COLORS` list in `src/build.mjs` drives the hero dial, colour lab, Wrap Studio and chips.

**Chatbot answers:** the `KB` list in `js/site.js`.

## Build

```bash
npm install
npm run build          # bundles the 3D (js/3d) and rebuilds every page
# or separately:
npm run build:3d
SITE_URL=https://carlise.nexlyr.solutions npm run build:pages
npm run serve          # preview locally
```

The 3D code is in `src/scene.js` (hero roll and PPF layers), `src/car.js` (Wrap Studio) and `src/common.js` (shared studio lighting). three.js is bundled and split, so the car only downloads when it scrolls into view.

## Assets

- `img/`: WebP stills from Carlise's own videos, logo cut-outs, posters rendered from the 3D scenes, studio car images
- `vid/`: short muted loops from Carlise's Instagram footage
- `og/`: 1200×630 share images, one per page (safe for the square WhatsApp crop)
- `models/`: 3D car, “458 Italia” by vicent091036, licensed CC BY 4.0 (credited in the footer; badges hidden in the scene)

## Deploying

- **Vercel:** import the repo, framework “Other”, no build command, output directory `.`. Add the domain `carlise.nexlyr.solutions`.
- **GitHub Pages:** Settings → Pages → deploy from branch `main`, folder `/`. The `CNAME` file already holds the domain.

---
Designed and built by Nexlyr Solutions, Karachi. Instagram [@nexlyr.solution](https://www.instagram.com/nexlyr.solution).

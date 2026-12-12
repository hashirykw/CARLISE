// Assembles every page from src/pages/*.html + the shared partials below.
// Run:  SITE_URL=https://your-domain node src/build.mjs
// Each page starts with a JSON comment:  <!--{"title":"…","desc":"…","path":"/","active":"home","og":"og/og-home.jpg","scripts":[]}-->
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = (process.env.SITE_URL || "https://carlise.nexlyr.solutions").replace(/\/$/, "");
const V = "9"; // bump to bust OG/CSS caches

const ICONS = `
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
<symbol id="i-arrow" viewBox="0 0 16 16"><path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5"/></symbol>
<symbol id="i-left" viewBox="0 0 16 16"><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" stroke-width="1.5"/></symbol>
<symbol id="i-right" viewBox="0 0 16 16"><path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.5"/></symbol>
<symbol id="i-down" viewBox="0 0 16 16"><path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.6"/></symbol>
<symbol id="i-heal" viewBox="0 0 24 24"><path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6l-8-3Z" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M8.5 12.5c1.2-1.6 2.2-1.6 3.5 0s2.3 1.6 3.5 0" fill="none" stroke="currentColor" stroke-width="1.4"/></symbol>
<symbol id="i-drop" viewBox="0 0 24 24"><path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11Z" fill="none" stroke="currentColor" stroke-width="1.4"/></symbol>
<symbol id="i-layers" viewBox="0 0 24 24"><path d="m12 3 9 5-9 5-9-5 9-5Z M3 12l9 5 9-5 M3 16l9 5 9-5" fill="none" stroke="currentColor" stroke-width="1.4"/></symbol>
<symbol id="i-rotate" viewBox="0 0 24 24"><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M18 3v4h-4M6 21v-4h4" fill="none" stroke="currentColor" stroke-width="1.4"/></symbol>
<symbol id="i-mail" viewBox="0 0 24 24"><path d="M3 6h18v12H3z M3 7l9 6 9-6" fill="none" stroke="currentColor" stroke-width="1.4"/></symbol>
<symbol id="i-phone" viewBox="0 0 24 24"><path d="M6 3h4l1.5 5-2.5 1.5a11 11 0 0 0 5.5 5.5L16 12.5l5 1.5v4a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2Z" fill="none" stroke="currentColor" stroke-width="1.4"/></symbol>
<symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="12" cy="9.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.4"/></symbol>
<symbol id="i-chat" viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4V5Z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 10.5h8" stroke="currentColor" stroke-width="1.6"/></symbol>
<symbol id="i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.6"/></symbol>
<symbol id="i-send" viewBox="0 0 16 16"><path d="M2 8h10M8 3.5 12.5 8 8 12.5" fill="none" stroke="currentColor" stroke-width="1.7"/></symbol>
<symbol id="i-play" viewBox="0 0 16 16"><path d="M4 2.5v11l9-5.5-9-5.5Z" fill="currentColor"/></symbol>
<symbol id="i-pause" viewBox="0 0 16 16"><path d="M4 2.5h3v11H4zM9 2.5h3v11H9z" fill="currentColor"/></symbol>
<symbol id="i-ig" viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor"/></symbol>
<symbol id="i-fb" viewBox="0 0 24 24"><path d="M14 8.5V7c0-.8.5-1.5 1.5-1.5H17V2.5h-2.5C11.9 2.5 11 4.3 11 6.6v1.9H8.5v3H11V21.5h3V11.5h2.6l.4-3H14Z" fill="currentColor"/></symbol>
<symbol id="i-yt" viewBox="0 0 24 24"><rect x="2.5" y="5.5" width="19" height="13" rx="3.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m10 9 5 3-5 3V9Z" fill="currentColor"/></symbol>
<symbol id="i-store" viewBox="0 0 24 24"><path d="M4 9h16l-1.2-4.5H5.2L4 9Zm0 0v11h16V9M9 20v-6h6v6" fill="none" stroke="currentColor" stroke-width="1.4"/></symbol>
<symbol id="i-globe" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3Z" fill="none" stroke="currentColor" stroke-width="1.4"/></symbol>
</svg>`;

const NAV = [
  ["home", "index.html", "Home"],
  ["films", "products.html", "Films", true],
  ["studio", "wrap-studio.html", "Wrap Studio"],
  ["oem", "oem-odm.html", "OEM / ODM"],
  ["factory", "about.html", "Factory"],
  ["contact", "contact.html", "Contact"],
];

const FILM_MENU = `
<a href="products.html#ppf"><span class="sw" style="background:linear-gradient(135deg,#f4f5f7,#cfd2d8 55%,#f9fafb)"></span><span><strong>Paint protection film</strong><span>Clear TPU, self-healing, 6–10 mil</span></span></a>
<a href="products.html#colour-ppf"><span class="sw" style="background:linear-gradient(135deg,#e1121e,#7a0710)"></span><span><strong>Colour PPF</strong><span>Protection and a colour change in one</span></span></a>
<a href="products.html#wrap"><span class="sw" style="background:linear-gradient(135deg,#6a2bd1,#1f4fd6 45%,#14b39a 80%,#7be36b)"></span><span><strong>Vinyl wrap film</strong><span>Gloss, matte, satin, carbon, chameleon</span></span></a>
<a href="products.html#tint"><span class="sw" style="background:linear-gradient(90deg,#000 0 20%,#1b1c20 20% 40%,#34363c 40% 60%,#5a5d65 60% 80%,#8c9099 80%)"></span><span><strong>Window tint</strong><span>Dyed, carbon, ceramic, nano-ceramic IR</span></span></a>
<a href="products.html#architectural"><span class="sw" style="background:linear-gradient(135deg,#a9b3bf,#3f4c5a 50%,#c7a76c)"></span><span><strong>Architectural film</strong><span>Solar control, privacy, mirror, frosted</span></span></a>`;

const themeSwitch = (id) => `<div class="theme" role="group" aria-label="Colour theme"><span class="thumb" aria-hidden="true"></span><button type="button" data-theme-set="dark" aria-pressed="true">Dark</button><button type="button" data-theme-set="light" aria-pressed="false">Light</button></div>`;

function head(m) {
  const url = SITE + (m.path || "/");
  const og = `${SITE}/${m.og || "og/og-home.jpg"}?v=${V}`;
  return `<!doctype html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${m.title}</title>
<meta name="description" content="${m.desc}">
<link rel="canonical" href="${url}">${m.noindex ? '\n<meta name="robots" content="noindex">\n<base href="/">' : ""}
<meta name="theme-color" content="#060607" media="(prefers-color-scheme: dark)">
<meta name="theme-color" content="#E6E6E9" media="(prefers-color-scheme: light)">
<script>(function(){try{var t=localStorage.getItem("cl-theme");if(!t)t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";document.documentElement.dataset.theme=t}catch(e){}})()</script>
<meta property="og:type" content="website">
<meta property="og:site_name" content="Carlise Premium Car Film">
<meta property="og:title" content="${m.ogTitle || m.title}">
<meta property="og:description" content="${m.desc}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${m.ogAlt || "Carlise TPU film roll on a black podium under a studio spotlight"}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${m.ogTitle || m.title}">
<meta name="twitter:description" content="${m.desc}">
<meta name="twitter:image" content="${og}">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="icon" href="favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="manifest" href="site.webmanifest">
<link rel="preload" href="fonts/instrument-serif-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/saira-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
${m.preload || ""}
<link rel="stylesheet" href="css/site.css?v=${V}">
<script type="application/ld+json">${JSON.stringify(m.ld || ORG)}</script>
</head>`;
}

const ORG = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Carlise Premium Car Film",
  legalName: "Guangdong Carlise Automotive Technology Co., Ltd.",
  alternateName: ["CLS PPF", "卡丽色"],
  url: SITE,
  logo: SITE + "/img/logo-lockup-dark.png",
  foundingDate: "2008",
  email: "Guangdongcalise@gmail.com",
  telephone: "+86 139 2582 9220",
  address: { "@type": "PostalAddress", streetAddress: "Building 28, Hongrun Valley Science and Technology Park, Qingcheng District", addressLocality: "Qingyuan", addressRegion: "Guangdong", addressCountry: "CN" },
  sameAs: ["https://www.instagram.com/carliseppf", "https://www.youtube.com/@CARLISEPPF", "https://www.facebook.com/profile.php?id=61579273418603", "https://guangdongkalise.en.alibaba.com"],
  makesOffer: ["Paint protection film", "Colour PPF", "Vinyl wrap film", "Window tint film", "Architectural window film"].map((n) => ({ "@type": "Offer", itemOffered: { "@type": "Product", name: n, brand: "Carlise" } })),
};

function header(active, cine) {
  const link = ([id, href, label, menu]) => {
    const cur = id === active ? ' aria-current="page"' : "";
    if (menu) return `<li><a class="nav-a" href="${href}"${cur} data-menu-btn aria-expanded="false" aria-controls="m-films">${label}<svg><use href="#i-down"/></svg></a><div class="menu glass" id="m-films" role="menu">${FILM_MENU}</div></li>`;
    return `<li><a class="nav-a" href="${href}"${cur}>${label}</a></li>`;
  };
  const L = NAV.filter(([id]) => ["films", "studio", "oem"].includes(id)).map(link).join("");
  const Rt = NAV.filter(([id]) => ["factory", "contact"].includes(id)).map(link).join("");
  const mlinks = NAV.map(([id, href, label]) => `<a href="${href}"${id === active ? ' aria-current="page"' : ""}>${label}<svg width="14" height="14"><use href="#i-right"/></svg></a>`).join("");
  return `<body class="${active === "home" ? "is-home" : cine ? "has-cine" : ""}">
${ICONS}
<a class="skip" href="#main">Skip to content</a>
<div class="nx" id="nx" role="note"><span class="nx-dot" aria-hidden="true"></span><span><span class="nx-hide-s">Concept website for Carlise, </span>designed and built by <b>Nexlyr Solutions</b></span><a href="https://www.instagram.com/nexlyr.solution" target="_blank" rel="noopener">Work with us</a><button type="button" aria-label="Hide this bar" data-nx-close><svg width="14" height="14"><use href="#i-x"/></svg></button></div>
<header class="hdr" id="hdr">
  <nav class="nav glass" aria-label="Main">
    <ul class="nav-links nav-l">${L}</ul>
    <a class="brand" href="index.html" aria-label="Carlise home"><img class="l-dark" src="img/logo-word-dark.webp" width="300" height="44" alt="Carlise"><img class="l-light" src="img/logo-word-light.webp" width="300" height="44" alt="Carlise"></a>
    <div class="nav-end">
      <ul class="nav-links nav-r">${Rt}</ul>
      ${themeSwitch()}
      <a class="btn btn--red btn--sm" href="contact.html?topic=catalogue">Catalogue</a>
      <button class="burger" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="mnav"><i></i></button>
    </div>
  </nav>
  <div class="mnav glass" id="mnav">${mlinks}${themeSwitch()}<a class="btn btn--red" href="contact.html?topic=catalogue">Get the catalogue</a></div>
</header>
<main id="main">`;
}

function footer() {
  return `</main>
<footer class="ftr">
  <div class="wrap">
    <div class="ftr-cta">
      <p class="ftr-st">Protect beyond <em>expectation.</em></p>
      <div class="hero-cta" style="margin-top:0"><a class="btn btn--red" href="contact.html?topic=catalogue">Get the catalogue<svg><use href="#i-arrow"/></svg></a><a class="btn btn--ghost" href="wrap-studio.html">Open the Wrap Studio</a></div>
    </div>
    <div class="ftr-top">
      <div class="ftr-brand">
        <img class="l-dark" src="img/logo-lockup-dark.webp" width="200" height="58" alt="Carlise Premium Car Film" loading="lazy">
        <img class="l-light" src="img/logo-lockup-light.webp" width="200" height="58" alt="Carlise Premium Car Film" loading="lazy">
        <p>Guangdong Carlise Automotive Technology Co., Ltd. Paint protection film manufacturer since 2008, shipping clear PPF, colour PPF, wrap and window film to over 50 countries.</p>
        <div class="social">
          <a href="https://www.instagram.com/carliseppf" target="_blank" rel="noopener" aria-label="Carlise on Instagram"><svg><use href="#i-ig"/></svg></a>
          <a href="https://www.youtube.com/@CARLISEPPF" target="_blank" rel="noopener" aria-label="Carlise on YouTube"><svg><use href="#i-yt"/></svg></a>
          <a href="https://www.facebook.com/profile.php?id=61579273418603" target="_blank" rel="noopener" aria-label="Carlise on Facebook"><svg><use href="#i-fb"/></svg></a>
          <a href="https://guangdongkalise.en.alibaba.com" target="_blank" rel="noopener" aria-label="Carlise store on Alibaba"><svg><use href="#i-store"/></svg></a>
        </div>
      </div>
      <div><h4>Films</h4><ul>
        <li><a href="products.html#ppf">Paint protection film</a></li><li><a href="products.html#colour-ppf">Colour PPF</a></li><li><a href="products.html#wrap">Vinyl wrap film</a></li><li><a href="products.html#tint">Window tint</a></li><li><a href="products.html#architectural">Architectural film</a></li></ul></div>
      <div><h4>Company</h4><ul>
        <li><a href="about.html">Factory and quality</a></li><li><a href="oem-odm.html">OEM / ODM</a></li><li><a href="oem-odm.html#ordering">MOQ and lead times</a></li><li><a href="oem-odm.html#faq">FAQ</a></li><li><a href="contact.html?topic=swatch">Swatch book</a></li><li><a href="wrap-studio.html">Wrap Studio (3D)</a></li></ul></div>
      <div><h4>Contact</h4><ul>
        <li><a href="mailto:Guangdongcalise@gmail.com">Guangdongcalise@gmail.com</a></li><li><a href="tel:+8613925829220">+86 139 2582 9220</a></li><li><a href="contact.html">Qingyuan, Guangdong, China</a></li></ul></div>
    </div>
    <span class="ftr-big" aria-hidden="true">CARLISE</span>
    <div class="ftr-legal"><a class="totop" href="#main" aria-label="Back to top"><svg width="14" height="14" style="transform:rotate(-90deg)"><use href="#i-arrow"/></svg>Back to top</a><span>© <span data-year>2026</span> Guangdong Carlise Automotive Technology Co., Ltd.</span><span>3D car model: “458 Italia” by vicent091036, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></span><span><a href="#" data-cookie-open>Cookie settings</a></span></div>
  </div>
  <div class="made"><i aria-hidden="true"></i><span>Concept website designed and developed by <a href="https://www.instagram.com/nexlyr.solution" target="_blank" rel="noopener">Nexlyr Solutions</a>, Karachi</span></div>
</footer>

<div class="cookie glass" id="cookie" role="dialog" aria-modal="false" aria-labelledby="ck-t" aria-describedby="ck-d">
  <h2 id="ck-t">Cookies, briefly</h2>
  <p id="ck-d">We use essential storage to remember your theme and choices. Analytics only load if you accept.</p>
  <div class="prefs">
    <label class="toggle">Essential (always on)<input type="checkbox" checked disabled></label>
    <label class="toggle">Analytics<input type="checkbox" id="ck-an"></label>
    <label class="toggle">Marketing<input type="checkbox" id="ck-mk"></label>
  </div>
  <div class="row">
    <button class="btn btn--ghost" type="button" data-ck="settings">Settings</button>
    <button class="btn btn--ghost" type="button" data-ck="reject">Reject</button>
    <button class="btn btn--red" type="button" data-ck="accept">Accept</button>
  </div>
</div>

<script id="cl-colors" type="application/json">${JSON.stringify(COLORS)}</script>
<button class="bot-fab" type="button" aria-label="Chat with Carlise" aria-expanded="false" aria-controls="bot"><span class="ping" aria-hidden="true"></span><svg class="c"><use href="#i-chat"/></svg><svg class="x"><use href="#i-x"/></svg></button>
<section class="bot glass" id="bot" aria-label="Carlise assistant" role="dialog">
  <div class="bot-h">
    <img src="img/bot-avatar.webp" width="40" height="40" alt="">
    <div><strong>Carlise assistant</strong><span>Instant answers. Sales replies by email.</span></div>
    <button type="button" aria-label="Close chat" data-bot-close><svg width="16" height="16"><use href="#i-x"/></svg></button>
  </div>
  <div class="bot-log" id="bot-log" aria-live="polite"></div>
  <div class="quick" id="bot-quick"></div>
  <form class="bot-f" id="bot-f"><label class="sr" for="bot-in">Your question</label><input id="bot-in" autocomplete="off" placeholder="Ask about MOQ, colours, shipping…"><button type="submit" aria-label="Send"><svg><use href="#i-send"/></svg></button></form>
</section>
`;
}

function scripts(list = []) {
  return `<script src="js/site.js?v=${V}" defer></script>\n${list.map((s) => `<script type="module" src="${s}?v=${V}"></script>`).join("\n")}\n</body>\n</html>\n`;
}


export const COLORS = [
  { id: "ferrari-red", name: "Ferrari Red", hex: "#B3121C", finish: "solid", label: "Gloss TPU", metal: 0.05, rough: 0.16 },
  { id: "midnight-purple", name: "Midnight Purple", hex: "#2B1447", finish: "metallic", label: "Metallic TPU", metal: 0.55, rough: 0.22 },
  { id: "nardo-grey", name: "Nardo Grey", hex: "#8A8D93", finish: "solid", label: "Gloss TPU", metal: 0.05, rough: 0.18 },
  { id: "sapphire-blue", name: "Sapphire Blue", hex: "#0D3FC4", finish: "metallic", label: "Metallic TPU", metal: 0.5, rough: 0.18 },
  { id: "chameleon", name: "Chameleon", hex: "#4A2C96", finish: "shift", label: "Colour-shift TPU", metal: 0.75, rough: 0.16, iri: 1 },
  { id: "emerald-green", name: "Emerald Green", hex: "#0A5C35", finish: "metallic", label: "Metallic TPU", metal: 0.5, rough: 0.2 },
  { id: "champagne-gold", name: "Champagne Gold", hex: "#C7A07A", finish: "metallic", label: "Metallic TPU", metal: 0.65, rough: 0.24 },
  { id: "mclaren-orange", name: "McLaren Orange", hex: "#F0640E", finish: "solid", label: "Gloss TPU", metal: 0.05, rough: 0.16 },
  { id: "sunflower-yellow", name: "Sunflower Yellow", hex: "#F2B807", finish: "solid", label: "Gloss TPU", metal: 0.05, rough: 0.16 },
  { id: "tiffany-blue", name: "Tiffany Blue", hex: "#6CCFD3", finish: "solid", label: "Gloss TPU", metal: 0.05, rough: 0.16 },
];
const dataAttrs = (c) => `data-id="${c.id}" data-name="${c.name}" data-hex="${c.hex}" data-metal="${c.metal}" data-rough="${c.rough}" data-label="${c.label}"${c.iri ? " data-iri" : ""} style="--c:${c.hex}"`;
const SWATCHES = COLORS.map((c, i) => `<button class="swatch" type="button" ${dataAttrs(c)} aria-pressed="${i === 0}" aria-label="Show ${c.name}"><i></i><span class="tip">${c.name}</span></button>`).join("");
const LAB = COLORS.map((c) => `<article class="roll" ${dataAttrs(c)} data-finish="${c.finish}">
  <div class="roll-media"><img src="img/roll-${c.id}.webp" width="600" height="925" alt="${c.name} colour PPF roll floating above the Carlise podium" loading="lazy" decoding="async"><video muted loop playsinline preload="none" data-src="vid/roll-${c.id}.mp4" aria-hidden="true"></video></div>
  <button class="try" type="button" data-try="${c.id}">Try on the car</button>
  <div class="roll-info"><div><strong>${c.name}</strong><span>${c.label}, 1.52 × 15 m</span></div><i aria-hidden="true"></i></div>
</article>`).join("\n");
const CHIPS = COLORS.map((c) => `<span class="chip" style="--c:${c.hex}"><i${c.iri ? ' style="background:linear-gradient(135deg,#6a2bd1,#1f4fd6 40%,#14b39a 75%,#7be36b)"' : ""}></i>${c.name}</span>`).join("");


const CARUI = (full) => `<div class="car-ui" data-car-ui>
  <div class="car-row"><span class="lbl">Colour PPF</span><div class="car-sw">${COLORS.map((c, i) => `<button class="swatch" type="button" data-car-color="${c.id}" data-name="${c.name}" data-label="${c.label}"${c.iri ? " data-iri" : ""} style="--c:${c.hex}" aria-pressed="${i === 0}" aria-label="${c.name}"><i></i><span class="tip">${c.name}</span></button>`).join("")}</div></div>
  <div class="car-row"><span class="lbl">Finish</span><div class="seg" role="group" aria-label="Finish"><button type="button" data-car-finish="gloss" aria-pressed="true">Gloss</button><button type="button" data-car-finish="satin" aria-pressed="false">Satin</button><button type="button" data-car-finish="matte" aria-pressed="false">Matte</button></div></div>
  ${full ? `<div class="car-row"><span class="lbl">Window tint (VLT)</span><div class="seg" role="group" aria-label="Window tint"><button type="button" data-car-tint="70" aria-pressed="false">70%</button><button type="button" data-car-tint="50" aria-pressed="false">50%</button><button type="button" data-car-tint="35" aria-pressed="true">35%</button><button type="button" data-car-tint="20" aria-pressed="false">20%</button><button type="button" data-car-tint="5" aria-pressed="false">5%</button></div></div>
  <div class="car-row"><span class="lbl">View</span><div class="seg" role="group" aria-label="Camera view"><button type="button" data-car-view="front" aria-pressed="true">Front</button><button type="button" data-car-view="side" aria-pressed="false">Side</button><button type="button" data-car-view="rear" aria-pressed="false">Rear</button><button type="button" data-car-view="top" aria-pressed="false">Top</button></div></div>` : ""}
</div>`;


import { existsSync } from "node:fs";
const WM = existsSync(join(ROOT, "src/worldmap.json")) ? JSON.parse(readFileSync(join(ROOT, "src/worldmap.json"), "utf8")) : null;
function worldMap() {
  if (!WM) return "";
  const inner = WM.svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  const hq = WM.pins.find((p) => p.id === "hq");
  const routes = WM.pins.filter((p) => p.id !== "hq").map((p, i) => { const mx = (hq.x + p.x) / 2, my = Math.min(hq.y, p.y) - Math.abs(hq.x - p.x) * 0.28; return `<path class="wm-route" d="M${hq.x} ${hq.y} Q${mx.toFixed(1)} ${my.toFixed(1)} ${p.x} ${p.y}" style="--d:${i * 0.25}s" pathLength="1"/>`; }).join("");
  const pins = WM.pins.map((p) => `<g class="wm-pin${p.id === "hq" ? " wm-pin--hq" : ""}" data-pin="${p.id}" transform="translate(${p.x} ${p.y})"><circle class="wm-ring" r="1.6"/><circle class="wm-dot" r="${p.id === "hq" ? 0.95 : 0.7}"/><text x="${p.id === "nbo" || p.id === "bkk" ? 1.6 : 1.4}" y="${p.id === "irq" ? -1.2 : p.id === "sh" ? -0.9 : 0.6}">${p.name}</text></g>`).join("");
  const legend = WM.pins.map((p) => `<li data-pin="${p.id}"><i></i><b>${p.name}</b><span>${p.note}</span></li>`).join("");
  return `<svg class="wmap" viewBox="56 10 76 40" role="img" aria-label="Map of Carlise markets: Qingyuan factory, Shanghai, Dubai, Riyadh, Iraq, Nairobi and Bangkok"><g class="wm-dots">${inner}</g><g class="wm-routes">${routes}</g><g class="wm-pins">${pins}</g></svg><template data-legend-src>${legend}</template>`;
}

const pagesDir = join(ROOT, "src/pages");
const urls = [];
for (const f of readdirSync(pagesDir).filter((f) => f.endsWith(".html"))) {
  const src = readFileSync(join(pagesDir, f), "utf8");
  const m = JSON.parse(src.match(/^<!--(\{.*?\})-->/s)[1]);
  const body = src.replace(/^<!--\{.*?\}-->\s*/s, "").replace("<!--@swatches-->", SWATCHES).replace("<!--@lab-->", LAB).replace("<!--@chips-->", CHIPS).replace("<!--@carui-full-->", CARUI(true)).replace("<!--@carui-->", CARUI(false)).replace("<!--@worldmap-->", worldMap());
  const html = head(m) + "\n" + header(m.active, m.cine) + "\n" + body + "\n" + footer() + scripts(m.scripts);
  writeFileSync(join(ROOT, f), html);
  if (!m.noindex) urls.push(SITE + (m.path || "/"));
  console.log("built", f);
}
writeFileSync(join(ROOT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>`).join("\n")}\n</urlset>\n`);
writeFileSync(join(ROOT, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);

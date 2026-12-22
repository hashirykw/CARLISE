// Version 2 of the site, frozen under /v2. Builds every page from src/pages/*.html plus the shared partials below.
// Run:  node src/build.mjs            (or)  SITE_URL=https://your-domain node src/build.mjs
// Each page starts with a JSON comment:
// <!--{"title":"…","desc":"…","path":"/","active":"home","og":"og/og-home.jpg"}-->
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = (process.env.SITE_URL || "https://carlise.nexlyr.solutions").replace(/\/$/, "");
const V = "21"; // bump to bust CSS / JS / OG caches

const EMAIL = "Guangdongcalise@gmail.com";
const PHONE = "+86 139 2582 9220";
const TEL = "+8613925829220";
const ADDRESS = "Building 28, Hongrun Valley Science and Technology Park, Qingcheng District, Qingyuan, Guangdong, China";

/* ---------- icons ---------- */
const ICONS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
<symbol id="i-arrow" viewBox="0 0 16 16"><path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6"/></symbol>
<symbol id="i-right" viewBox="0 0 16 16"><path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.6"/></symbol>
<symbol id="i-down" viewBox="0 0 16 16"><path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.6"/></symbol>
<symbol id="i-mail" viewBox="0 0 24 24"><path d="M3 6h18v12H3z M3 7l9 6 9-6" fill="none" stroke="currentColor" stroke-width="1.5"/></symbol>
<symbol id="i-phone" viewBox="0 0 24 24"><path d="M6 3h4l1.5 5-2.5 1.5a11 11 0 0 0 5.5 5.5L16 12.5l5 1.5v4a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2Z" fill="none" stroke="currentColor" stroke-width="1.5"/></symbol>
<symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="9.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.5"/></symbol>
<symbol id="i-store" viewBox="0 0 24 24"><path d="M4 9h16l-1.2-4.5H5.2L4 9Zm0 0v11h16V9M9 20v-6h6v6" fill="none" stroke="currentColor" stroke-width="1.5"/></symbol>
<symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="1.5"/></symbol>
<symbol id="i-chat" viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4V5Z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 10.5h8" stroke="currentColor" stroke-width="1.6"/></symbol>
<symbol id="i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.7"/></symbol>
<symbol id="i-play" viewBox="0 0 16 16"><path d="M4 2.5v11l9-5.5-9-5.5Z" fill="currentColor"/></symbol>
<symbol id="i-pause" viewBox="0 0 16 16"><path d="M4 2.5h3v11H4zM9 2.5h3v11H9z" fill="currentColor"/></symbol>
<symbol id="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" stroke="currentColor" stroke-width="1.5"/></symbol>
<symbol id="i-moon" viewBox="0 0 24 24"><path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z" fill="none" stroke="currentColor" stroke-width="1.5"/></symbol>
<symbol id="i-ig" viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor"/></symbol>
<symbol id="i-fb" viewBox="0 0 24 24"><path d="M14 8.5V7c0-.8.5-1.5 1.5-1.5H17V2.5h-2.5C11.9 2.5 11 4.3 11 6.6v1.9H8.5v3H11V21.5h3V11.5h2.6l.4-3H14Z" fill="currentColor"/></symbol>
<symbol id="i-yt" viewBox="0 0 24 24"><rect x="2.5" y="5.5" width="19" height="13" rx="3.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m10 9 5 3-5 3V9Z" fill="currentColor"/></symbol>
</svg>`;
const ic = (id, w = 16) => `<svg width="${w}" height="${w}" aria-hidden="true"><use href="#${id}"/></svg>`;

/* ---------- navigation ---------- */
const NAV = [
  ["films", "products.html", "Films", true],
  ["oem", "oem-odm.html", "Private label"],
  ["dist", "distributors.html", "Distribution"],
  ["factory", "about.html", "Factory & QC"],
  ["contact", "contact.html", "Contact"],
];
const FILMS = [
  ["ppf", "Paint protection film", "Clear aliphatic TPU, 6–10 mil, self-healing"],
  ["colour-ppf", "Colour PPF", "Colour change and protection in one film"],
  ["wrap", "Vinyl wrap film", "Gloss, matte, satin, carbon, chameleon"],
  ["tint", "Window tint", "Dyed, carbon, ceramic, nano-ceramic IR"],
  ["architectural", "Architectural film", "Solar control, privacy, frosted, mirror"],
];
const MEGA = FILMS.map(([id, t, s], i) => `<a href="products.html#${id}"><span class="code">0${i + 1}</span><span><b>${t}</b><span>${s}</span></span></a>`).join("") +
  `<a class="mega-all" href="products.html#compare"><b>Compare all five lines</b>${ic("i-arrow")}</a>`;

/* ---------- data ---------- */
const COLORS = [
  ["ferrari-red", "Ferrari Red", "Gloss TPU"],
  ["midnight-purple", "Midnight Purple", "Metallic TPU"],
  ["nardo-grey", "Nardo Grey", "Gloss TPU"],
  ["sapphire-blue", "Sapphire Blue", "Metallic TPU"],
  ["chameleon", "Chameleon", "Colour-shift TPU"],
  ["emerald-green", "Emerald Green", "Metallic TPU"],
  ["champagne-gold", "Champagne Gold", "Metallic TPU"],
  ["mclaren-orange", "McLaren Orange", "Gloss TPU"],
  ["sunflower-yellow", "Sunflower Yellow", "Gloss TPU"],
  ["tiffany-blue", "Tiffany Blue", "Gloss TPU"],
];
const COLOURS = `<ul class="colours">${COLORS.map(([id, n, f]) => `<li class="colour"><figure><img src="img/roll-${id}.webp" width="600" height="925" alt="${n} colour PPF roll" loading="lazy" decoding="async"></figure><div><b>${n}</b><span>${f} · 1.52 × 15 m</span></div></li>`).join("")}</ul>`;

/* ---------- market map: dotted land as one stroked path, pins as squares ---------- */
function worldMap() {
  const f = join(ROOT, "src/worldmap.json");
  if (!existsSync(f)) return "";
  const WM = JSON.parse(readFileSync(f, "utf8"));
  const [vx, vy, vw, vh] = [54, 12, 72, 36];
  const dots = [...WM.svg.matchAll(/cx="([\d.]+)" cy="([\d.]+)"/g)].map((m) => [+m[1], +m[2]]).filter(([x, y]) => x >= vx + .3 && x <= vx + vw - .3 && y >= vy + .3 && y <= vy + vh - .3);
  const d = dots.map(([x, y]) => `M${x} ${y}h0`).join("");
  const hq = WM.pins.find((p) => p.id === "hq");
  const routes = WM.pins.filter((p) => p.id !== "hq").map((p) => {
    const mx = (hq.x + p.x) / 2, my = Math.min(hq.y, p.y) - Math.abs(hq.x - p.x) * 0.22 - 1.5;
    return `<path class="route" d="M${hq.x} ${hq.y.toFixed(2)}Q${mx.toFixed(2)} ${my.toFixed(2)} ${p.x} ${p.y.toFixed(2)}"/>`;
  }).join("");
  const off = { hq: [1.3, 1.9], sh: [1.3, -.7], dxb: [1.3, 1.7], ruh: [-6.4, 1.9], irq: [1.3, -.5], nbo: [1.3, .45], bkk: [-6.6, 1.9] };
  const pins = WM.pins.map((p) => { const [tx, ty] = off[p.id] || [1.2, .5]; return `<g class="pin${p.id === "hq" ? " pin--hq" : ""}" data-pin="${p.id}" transform="translate(${p.x} ${p.y.toFixed(2)})"><rect x="-.55" y="-.55" width="1.1" height="1.1"/><text x="${tx}" y="${ty}">${p.name}</text></g>`; }).join("");
  const list = WM.pins.map((p) => `<li class="${p.id === "hq" ? "hq" : ""}" data-pin="${p.id}"><b>${p.name}</b><span>${p.note}</span></li>`).join("");
  return `<div class="mk"><div class="map"><svg viewBox="${vx} ${vy} ${vw} ${vh}" role="img" aria-label="Map of Carlise's factory in Qingyuan and markets in Shanghai, Dubai, Riyadh, Iraq, Nairobi and Bangkok"><path class="land" d="${d}"/>${routes}${pins}</svg></div><ul class="pins" aria-label="Markets on the map">${list}</ul></div>`;
}

/* ---------- RFQ band (reused) ---------- */
const RFQ = (title = "Get the catalogue and trade price list.", text = "Leave a work email and tell us how you sell. Kitty from export sales replies in English with the catalogue, prices and sample options, usually within one working day (China time).", topic = "catalogue") => `
<section class="sec sec--follow" aria-labelledby="rfq-t">
  <div class="wrap">
    <div class="rfq">
      <div>
        <h2 class="h2" id="rfq-t">${title}</h2>
        <p class="lead" style="margin-top:var(--space-md)">${text}</p>
        <form class="qform" action="contact.html" method="get" data-qform>
          <div class="field"><label for="q-email">Work email</label><input class="input" id="q-email" name="email" type="email" placeholder="you@company.com" autocomplete="email" required></div>
          <div class="field"><label for="q-type">Your business</label>
            <div class="sel"><select id="q-type" name="type"><option value="">Choose one</option><option value="distributor">Distributor or importer</option><option value="brand">Private label brand</option><option value="installer">Installer or detailing shop</option><option value="contractor">Glass or building contractor</option><option value="other">Something else</option></select></div>
          </div>
          <input type="hidden" name="topic" value="${topic}">
          <button class="btn btn--primary" type="submit">Request the price list${ic("i-arrow")}</button>
        </form>
      </div>
      <div>
        <div class="rep"><img src="img/kitty.webp" width="240" height="300" alt="Kitty from Carlise export sales" loading="lazy"><div><b>Kitty</b><p>Export sales, Carlise. Catalogue, prices, samples and private label.</p></div></div>
        <div class="lines">
          <a href="mailto:${EMAIL}">${ic("i-mail", 18)}${EMAIL}</a>
          <a href="tel:${TEL}">${ic("i-phone", 18)}${PHONE}</a>
          <a href="https://guangdongkalise.en.alibaba.com" target="_blank" rel="noopener">${ic("i-store", 18)}Carlise store on Alibaba</a>
        </div>
      </div>
    </div>
  </div>
</section>`;

/* ---------- head ---------- */
const ORG = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Carlise Premium Car Film",
  legalName: "Guangdong Carlise Automotive Technology Co., Ltd.",
  alternateName: ["CLS PPF", "卡丽色", "Kalise"],
  url: SITE,
  logo: SITE + "/img/logo-lockup-light.png",
  foundingDate: "2008",
  email: EMAIL,
  telephone: PHONE,
  address: { "@type": "PostalAddress", streetAddress: "Building 28, Hongrun Valley Science and Technology Park, Qingcheng District", addressLocality: "Qingyuan", addressRegion: "Guangdong", addressCountry: "CN" },
  sameAs: ["https://www.carliseppf.com", "https://www.instagram.com/carliseppf", "https://www.youtube.com/@CARLISEPPF", "https://www.facebook.com/profile.php?id=61579273418603", "https://guangdongkalise.en.alibaba.com"],
  makesOffer: ["Paint protection film", "Colour PPF", "Vinyl wrap film", "Window tint film", "Architectural window film"].map((n) => ({ "@type": "Offer", itemOffered: { "@type": "Product", name: n, brand: "Carlise" } })),
};

function head(m) {
  const url = SITE + (m.path || "/");
  const og = `${SITE}/${m.og || "og/og-home.jpg"}?v=${V}`;
  const ld = m.faq ? [ORG, m.faq] : ORG;
  return `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${m.title}</title>
<meta name="description" content="${m.desc}">
<link rel="canonical" href="${url}">${m.noindex ? '\n<meta name="robots" content="noindex">\n<base href="/">' : ""}
<meta name="theme-color" content="#F6F7F8">
<script>(function(){var d=document.documentElement;d.classList.add("js");try{var t=localStorage.getItem("cl-theme");if(t==="dark"||t==="light")d.dataset.theme=t}catch(e){}})()</script>
<meta property="og:type" content="website">
<meta property="og:site_name" content="Carlise Premium Car Film">
<meta property="og:title" content="${m.ogTitle || m.title}">
<meta property="og:description" content="${m.desc}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${m.ogAlt || "Carlise: factory-direct car film for the trade"}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${m.ogTitle || m.title}">
<meta name="twitter:description" content="${m.desc}">
<meta name="twitter:image" content="${og}">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="icon" href="favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="manifest" href="site.webmanifest">
<link rel="preload" href="fonts/archivo-latin-normal.woff2" as="font" type="font/woff2" crossorigin>
${m.preload || ""}
<link rel="stylesheet" href="css/site.css?v=${V}">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>`;
}

/* ---------- header ---------- */
const V3 = { "/": "/", "/products.html": "/films.html", "/oem-odm.html": "/private-label.html", "/distributors.html": "/distribution.html", "/about.html": "/factory.html", "/contact.html": "/contact.html" };
const V1 = { "/": "v1/index.html", "/products.html": "v1/products.html", "/oem-odm.html": "v1/oem-odm.html", "/about.html": "v1/about.html", "/contact.html": "v1/contact.html" };
function header(active, path) {
  const vsw = `<nav class="vsw" aria-label="Site version"><a href="${V1[path] || "v1/index.html"}" title="See the original version">V1</a><span aria-current="page">V2</span><a href="..${V3[path] === "/" || !V3[path] ? "/index.html" : V3[path]}" title="See the new 3D version">V3</a></nav>`;
  const items = NAV.map(([id, href, label, mega]) => {
    const cur = id === active ? ' aria-current="page"' : "";
    if (mega) return `<li><a class="nav-a" href="${href}"${cur} data-mega-btn aria-expanded="false" aria-controls="mega">${label}${ic("i-down", 12)}</a><div class="mega" id="mega">${MEGA}</div></li>`;
    return `<li><a class="nav-a" href="${href}"${cur}>${label}</a></li>`;
  }).join("");
  const m = NAV.map(([id, href, label, mega]) => `<a class="mnav-a" href="${href}"${id === active ? ' aria-current="page"' : ""}>${label}${ic("i-right")}</a>${mega ? `<div class="mnav-sub">${FILMS.map(([fid, t]) => `<a href="products.html#${fid}">${t}</a>`).join("")}</div>` : ""}`).join("");
  return `<body>
${ICONS}
<a class="skip" href="#main">Skip to content</a>
<aside class="nx" id="nx" aria-label="Site credit"><span><span class="nx-long">Concept website for Carlise, designed and built by </span><span class="nx-short">Built by </span><b>Nexlyr Solutions</b></span><a href="https://www.instagram.com/nexlyr.solution" target="_blank" rel="noopener">Work with us</a><button type="button" aria-label="Hide this bar" data-nx-close>${ic("i-x", 14)}</button></aside>
<header class="hdr" id="hdr">
  <div class="wrap hdr-in">
    <a class="brand" href="index.html" aria-label="Carlise home"><img class="logo-on-light" src="img/logo-word-light.webp" width="164" height="22" alt="Carlise"><img class="logo-on-dark" src="img/logo-word-dark.webp" width="164" height="22" alt="Carlise"></a>
    <nav class="nav-wrap" aria-label="Main"><ul class="nav">${items}</ul></nav>
    <div class="hdr-end">
      ${vsw}
      <button class="icon-btn theme-btn" type="button" data-theme-toggle aria-label="Switch to dark theme"><svg class="i-sun" aria-hidden="true"><use href="#i-sun"/></svg><svg class="i-moon" aria-hidden="true"><use href="#i-moon"/></svg></button>
      <a class="btn btn--primary btn--sm" href="contact.html?topic=catalogue">Request a quote</a>
      <button class="icon-btn burger" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="mnav"><i></i></button>
    </div>
  </div>
  <div class="mnav" id="mnav">${m}
    <a class="btn btn--primary" href="contact.html?topic=catalogue">Request a quote${ic("i-arrow")}</a>
    <div class="mnav-contact small"><a href="mailto:${EMAIL}">${EMAIL}</a><a href="tel:${TEL}">${PHONE}</a></div>
  </div>
</header>
<main id="main">`;
}

/* ---------- footer, assistant, cookie ---------- */
function footer() {
  return `</main>
<footer class="ftr">
  <div class="wrap">
    <div class="ftr-top">
      <div class="ftr-brand">
        <img src="img/logo-word-dark.webp" width="178" height="24" alt="Carlise" loading="lazy">
        <p>Clear and colour PPF, vinyl wrap, window tint and architectural film, made in Qingyuan, Guangdong since 2008 for distributors, installers and private label brands.</p>
        <p class="legal">Guangdong Carlise Automotive Technology Co., Ltd.<br>${ADDRESS}</p>
        <div class="social">
          <a href="https://www.instagram.com/carliseppf" target="_blank" rel="noopener" aria-label="Carlise on Instagram">${ic("i-ig", 18)}</a>
          <a href="https://www.youtube.com/@CARLISEPPF" target="_blank" rel="noopener" aria-label="Carlise on YouTube">${ic("i-yt", 18)}</a>
          <a href="https://www.facebook.com/profile.php?id=61579273418603" target="_blank" rel="noopener" aria-label="Carlise on Facebook">${ic("i-fb", 18)}</a>
          <a href="https://guangdongkalise.en.alibaba.com" target="_blank" rel="noopener" aria-label="Carlise store on Alibaba">${ic("i-store", 18)}</a>
        </div>
      </div>
      <div class="ftr-cols">
        <div class="ftr-col"><h2>Films</h2><ul>${FILMS.map(([id, t]) => `<li><a href="products.html#${id}">${t}</a></li>`).join("")}</ul></div>
        <div class="ftr-col"><h2>Trade</h2><ul><li><a href="oem-odm.html">Private label</a></li><li><a href="oem-odm.html#terms">MOQ and lead times</a></li><li><a href="distributors.html">Distribution</a></li><li><a href="about.html">Factory and QC</a></li><li><a href="oem-odm.html#faq">Buyer FAQ</a></li></ul></div>
        <div class="ftr-col"><h2>Export sales</h2><ul><li><a href="mailto:${EMAIL}">${EMAIL}</a></li><li><a href="tel:${TEL}">${PHONE}</a></li><li><a href="contact.html?topic=swatch">Order samples</a></li><li><a href="contact.html?topic=visit">Book a factory visit</a></li><li><a href="contact.html">All enquiries</a></li></ul></div>
      </div>
    </div>
    <div class="ftr-bottom"><span>© <span data-year>2026</span> Guangdong Carlise Automotive Technology Co., Ltd.</span><nav aria-label="Legal"><button type="button" data-cookie-open>Cookie settings</button><a href="#main">Back to top</a></nav></div>
  </div>
  <div class="made">Concept website designed and developed by <a href="https://www.instagram.com/nexlyr.solution" target="_blank" rel="noopener">Nexlyr Solutions</a>, Karachi</div>
</footer>

<button class="fab" type="button" aria-expanded="false" aria-controls="bot" data-bot-fab aria-label="Ask about MOQ, lead times"><svg class="i-chat" width="18" height="18" aria-hidden="true"><use href="#i-chat"/></svg><svg class="i-x" width="18" height="18" aria-hidden="true"><use href="#i-x"/></svg><span>Ask about MOQ, lead times</span></button>
<section class="bot" id="bot" role="dialog" aria-label="Carlise assistant" aria-modal="false">
  <div class="bot-head"><img src="img/bot-avatar.webp" width="36" height="36" alt=""><div><b>Carlise assistant</b><span>Instant answers · export sales replies by email</span></div><button class="icon-btn" type="button" aria-label="Close assistant" data-bot-close>${ic("i-x", 16)}</button></div>
  <div class="bot-log" id="bot-log" aria-live="polite"></div>
  <div class="bot-quick" id="bot-quick"></div>
  <form class="bot-form" id="bot-form" autocomplete="off"><label class="sr" for="bot-in">Your question</label><input class="input" id="bot-in" placeholder="Ask about MOQ, colours, shipping"><button class="btn btn--primary" type="submit" aria-label="Send">${ic("i-arrow")}</button></form>
</section>

<div class="cookie" id="cookie" role="region" aria-label="Cookie consent">
  <p>We use essential cookies to run this site, and analytics only if you allow them.</p>
  <div class="prefs"><label>Essential <input type="checkbox" checked disabled></label><label>Analytics <input type="checkbox" id="ck-analytics"></label></div>
  <div class="actions"><button class="btn btn--primary" type="button" data-ck="all">Accept all</button><button class="btn btn--ghost" type="button" data-ck="essential">Essential only</button><button class="btn btn--ghost" type="button" data-ck="prefs">Settings</button></div>
</div>
<script src="js/site.js?v=${V}" defer></script>
</body>
</html>
`;
}

/* V2 is kept under /v2 for comparison: it shares /img and /vid with the other versions, stays out of Google,
   and points search engines at the matching V3 page. */
const archive = (h, path) => h
  .replace(/(href|src|poster|data-src)="(img\/|vid\/|v1\/|favicon|apple-touch-icon|site\.webmanifest)/g, '$1="../$2')
  .replaceAll(`${SITE}/og/`, `${SITE}/v2/og/`)
  .replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${SITE}${V3[path] || "/"}">\n<meta name="robots" content="noindex, follow">`);

/* ---------- build ---------- */
const pagesDir = join(ROOT, "src/pages");
const urls = [];
for (const f of readdirSync(pagesDir).filter((f) => f.endsWith(".html"))) {
  const src = readFileSync(join(pagesDir, f), "utf8");
  const m = JSON.parse(src.match(/^<!--(\{.*?\})-->/s)[1]);
  let body = src.replace(/^<!--\{.*?\}-->\s*/s, "")
    .replaceAll("<!--@worldmap-->", worldMap())
    .replaceAll("<!--@colours-->", COLOURS)
    .replaceAll("<!--@rfq-->", RFQ())
    .replaceAll("{{arrow}}", ic("i-arrow")).replaceAll("{{mailicon}}", ic("i-mail", 18)).replaceAll("{{phoneicon}}", ic("i-phone", 18)).replaceAll("{{storeicon}}", ic("i-store", 18)).replaceAll("{{igicon}}", ic("i-ig", 18))
    .replaceAll("{{email}}", EMAIL).replaceAll("{{phone}}", PHONE).replaceAll("{{tel}}", TEL).replaceAll("{{address}}", ADDRESS);
  const custom = body.match(/<!--@rfq:(.*?)-->/s);
  if (custom) { const [t, x, tp] = custom[1].split("|"); body = body.replace(custom[0], RFQ(t, x, tp || "catalogue")); }
  if (m.faqFrom) {
    const qa = [...body.matchAll(/<summary>(.*?)<i><\/i><\/summary><div class="ans"><p>(.*?)<\/p>/gs)].map(([, q, a]) => ({ "@type": "Question", name: q.trim(), acceptedAnswer: { "@type": "Answer", text: a.replace(/<[^>]+>/g, "").trim() } }));
    if (qa.length) m.faq = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qa };
  }
  const html = head(m) + "\n" + header(m.active, m.path || "/") + "\n" + body.trim() + "\n" + footer();
  writeFileSync(join(ROOT, f), archive(html, m.path || "/"));
  if (!m.noindex) urls.push(SITE + (m.path || "/"));
  console.log("built", f);
}

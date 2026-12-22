import { SITE as S, LINES, COLOURS, PINS, FAQ, CARS, TOUR, DESK } from "./data.mjs";
export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
/* matching page in each earlier version, for the switch in the concept bar */
const VER = { "films.html": ["v1/products.html", "v2/products.html"], "private-label.html": ["v1/oem-odm.html", "v2/oem-odm.html"], "distribution.html": ["v1/index.html", "v2/distributors.html"], "factory.html": ["v1/about.html", "v2/about.html"], "contact.html": ["v1/contact.html", "v2/contact.html"] };
const NAV = [["films.html", "Films"], ["private-label.html", "Private label"], ["distribution.html", "Distribution"], ["factory.html", "Factory"]];
export const img = (f, alt, w, h, extra = 'loading="lazy" decoding="async"') => `<img src="img/${f}" alt="${esc(alt)}" width="${w}" height="${h}" ${extra}>`;
export const top = (h2, lead, id = "", tag = "h2") => `<div class="top"><${tag}${id ? ` id="${id}"` : ""} data-wipe>${h2}</${tag}><p class="lead">${lead}</p></div>`;
const pp = `<button class="pp" type="button" aria-pressed="true" aria-label="Pause video"><svg class="pa" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 2h4v12H3zM9 2h4v12H9z"/></svg><svg class="pl" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 1.5 14 8 3 14.5z"/></svg></button>`;
export const vid = (f, label, h3, p) => `<article class="vid"><video muted loop playsinline preload="none" poster="img/${f}-poster.webp" data-src="vid/${f}.mp4" width="540" height="720" aria-label="${esc(label)}"></video>${pp}${h3 ? `<h3>${h3}</h3><p>${p}</p>` : ""}</article>`;
export const loopv = (f, label) => `<div class="vid"><video muted loop playsinline preload="none" poster="img/${f}-poster.webp" data-src="vid/${f}.mp4" aria-label="${esc(label)}"></video>${pp}</div>`;
export const stage = (name, label, attrs = "", inner = "", poster = name) => `<div class="stage" data-scene="${name}" role="img" aria-label="${esc(label)}" ${attrs}>${poster ? `<img class="ph l" src="img/p-${poster}-light.webp" alt="" width="1600" height="900" loading="lazy"><img class="ph d" src="img/p-${poster}-dark.webp" alt="" width="1600" height="900" loading="lazy">` : ""}${inner}</div>`;

export const specs = (l) => `<dl class="dl"><div><dt>Built on</dt><dd>${l.base}</dd></div><div><dt>Format</dt><dd>${l.format}</dd></div><div><dt>Minimum order</dt><dd>${l.moq}</dd></div><div><dt>Production</dt><dd>${l.lead}</dd></div><div><dt>Warranty</dt><dd>${l.warranty}</dd></div><div><dt>Private label</dt><dd>${l.id === "arch" ? "On request" : l.id === "tint" ? "Yes, with custom VLT" : "Yes"}</dd></div></dl>`;
export const range = () => `<div class="rg" data-range>
  <p class="hollow" aria-hidden="true">${LINES[0].big}</p>
  ${stage("range", "Five rolls of film in 3D: clear PPF, colour PPF, carbon vinyl wrap, window tint and gold architectural film")}
  <div class="tabs" role="tablist" aria-label="Film lines">${LINES.map((l, i) => `<button class="tab" role="tab" type="button" id="tab-${l.id}" aria-controls="sp-${l.id}" aria-selected="${!i}" ${i ? 'tabindex="-1"' : ""} data-line="${l.id}" data-big="${l.big}">${l.tab}</button>`).join("")}</div>
  ${LINES.map((l, i) => `<div class="spec" role="tabpanel" id="sp-${l.id}" aria-labelledby="tab-${l.id}" ${i ? "hidden" : ""}><div class="t"><p class="lead">${l.text}</p><div class="row"><button class="btn p" type="button" data-add="${l.id}">Add to quote sheet</button><a class="lk" href="films.html#${l.id}">Full specification</a></div></div>${specs(l)}</div>`).join("")}
  <p class="small mute">Typical figures. Your proforma invoice confirms exact quantities, dates and warranty.</p>
</div>`;

export const heal = (h, lead, tag = "h2", cls = "") => `<section class="heal ${cls}" aria-labelledby="heal-t"><div class="wrap">${top(h, lead, "heal-t", tag)}</div>
  <div style="position:relative">${stage("heal", "Glossy black body panel under inspection lights, covered in fine scratches", 'data-heal')}
  <div class="ctl glass"><p data-heal-say aria-live="polite">Drag across the panel to scratch it.</p><button class="btn p" type="button" data-heat>Apply heat</button></div></div></section>`;
export const lab = () => `<section class="black lab"><div class="wrap lbx"><div><h2 data-wipe>The same test, on camera</h2><p class="lead">Sample film from the production line, filmed as we run it live at trade shows.</p></div>
  <div class="vids">${vid("cut-self-heal", "A brush scratches the film and hot water heals it", "Self-healing", "A brass brush scores the top coat. Hot water closes the marks.")}${vid("cut-steel-hotwater", "Hot water closes the marks left by steel wool", "Steel wool and heat", "Rubbed with steel wool, then rinsed with hot water.")}${vid("cut-puncture", "Puncture and tear resistance rig test", "Puncture and tear", "Stretched to wrapping tension, then pressed on a point.")}${vid("cut-hydrophobic", "Water beading on Carlise PPF", "Hydrophobic", "Water beads and takes the road dirt with it.")}</div></div></section>`;

/* the real hall, as a room */
export const hallPic = (eager) => `<picture><source media="(max-width:760px),(max-aspect-ratio:3/4)" srcset="img/x-hall-m.webp" width="900" height="1565"><img src="img/x-hall.webp" alt="" width="2200" height="1467" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'}></picture>`;
export const bar = `<dl class="bar glass dk"><div><dt>Making car film</dt><dd>16+ years</dd></div><div><dt>Export markets</dt><dd>50+ countries</dd></div><div><dt>Minimum, stock colour PPF</dt><dd>1 roll</dd></div><div><dt>PPF production</dt><dd>5–12 days</dd></div><div><dt>USA, Europe, Gulf, SE Asia</dt><dd>Duties paid</dd></div></dl>`;
export const tour = () => `<section class="tour" data-tour aria-labelledby="tr-t"><div class="tpin"><div class="wrap"><div class="tg"><div><h2 id="tr-t" data-wipe>Follow a roll through the plant</h2><p class="lead">Every stage happens in Building 28, Qingyuan.</p></div><ol class="tl">${TOUR.map(([t, p, f, w, h, alt], i) => `<li${i ? "" : ' class="on"'}><button type="button" data-step="${i}"><span>${i + 1}</span>${t}</button><p><span>${p}</span></p><figure>${img(f + ".webp", alt, w, h)}</figure></li>`).join("")}</ol></div></div></div></section>`;
export const cars = (list = CARS) => `<div class="cars" data-cars>${list.map(([f, w, h, t, d, c]) => `<button type="button"${c ? ` class="${c}"` : ""} data-zoom="img/${f}.webp" data-t="${t}" data-d="${d}">${img(f + ".webp", `Car in ${t} film by Carlise: ${d}`, w, h)}<span>${t}<i>${d}</i></span></button>`).join("")}</div>`;
export const visits = () => `<div class="vis">${loopv("iraq-partnership", "Rabar Shop signs as Carlise distributor for Iraq").replace("</div>", "<figcaption>Rabar Shop signs as distributor for Iraq</figcaption></div>")}<figure>${img("x-showroom.webp", "Clients in the Carlise showroom, in front of the film rolls and colour wall", 1200, 895)}<figcaption>Clients in the Carlise showroom</figcaption></figure><figure>${img("c-visit.webp", "A distributor in a clean-room coat and hair net on the Carlise production floor", 720, 698)}<figcaption>A distributor on the production floor</figcaption></figure><figure>${img("x-visit-office.webp", "Carlise sales team at a client meeting", 1000, 734)}<figcaption>At a client meeting</figcaption></figure></div>`;
export const tools = () => `<div class="tools">
  <form class="tool glass" data-plan><div><h3>How many rolls do I need?</h3><p>For stock colour PPF and pattern wraps, from the cars you do.</p></div>
    <div class="seg" role="group" aria-label="Film"><button type="button" data-len="15" data-id="colour" aria-pressed="true">Colour PPF, 15 m</button><button type="button" data-len="28" data-id="wrap" aria-pressed="false">Pattern wrap, 28 m</button></div>
    <div class="tr"><div class="f"><label for="pl-c">Full cars a month</label><input class="in" id="pl-c" type="number" inputmode="numeric" min="1" max="999" value="8"></div><div class="f"><label for="pl-m">Metres you use per car</label><input class="in" id="pl-m" type="number" inputmode="numeric" min="1" max="60" value="15"></div></div>
    <div class="f"><label for="pl-n">Months of stock: <span data-pn>2</span></label><input type="range" id="pl-n" min="1" max="6" value="2"></div>
    <div class="rs"><p><b data-pr>16</b><br><span data-pt></span></p><button class="btn p" type="submit">Add to quote sheet</button></div></form>
  <div class="tool glass" data-vlt><div><h3>How dark is 35%?</h3><p>Slide to see the view through tint at each VLT, from 5% to 70%.</p></div>
    <div class="vlt">${img("x-building.webp", "The Carlise factory, Building 28 in Qingyuan, seen half through window tint", 1400, 800)}<i></i><span>Bare glass</span><span data-vn>35% VLT</span></div>
    <div class="f"><label for="vl">Visible light through the film</label><input type="range" id="vl" min="5" max="70" step="1" value="35"></div>
    <div class="rs"><p>A guide on screen. Limits for front windows differ by country, so check yours.</p><button class="btn g" type="button" data-add="tint">Add tint</button></div></div></div>`;
export const buyers = (B) => `<div class="by" data-by><div>${B.map(([t, f, w, h, alt, li, [lt, lh]], i) => `<details name="buyer"${i ? "" : " open"} data-i="${i}"><summary><b>${t}</b><span class="pm" aria-hidden="true"></span></summary><div class="bd">${img(f, alt, w, h)}<ul class="tick">${li.map((x) => `<li>${x}</li>`).join("")}</ul><a class="lk" href="${lh}">${lt}</a></div></details>`).join("")}</div><div class="bp" aria-hidden="true">${B.map(([, f, w, h], i) => `<img src="img/${f}" alt="" width="${w}" height="${h}" loading="lazy"${i ? "" : ' class="on"'}>`).join("")}</div></div>`;

export const label = (h, lead, tag = "h2", cls = "sec") => `<section class="lb ${cls}" id="studio" aria-labelledby="lb-t"><div class="wrap">${top(h, lead, "lb-t", tag)}
  <div class="lbg">${stage("label", "3D preview of film cartons and a roll printed with your brand name. Drag to turn it.", "data-label")}
  <form class="lbf glass" data-label-form>
    <div class="f"><label for="lb-name">Your brand name</label><input class="in big" id="lb-name" name="name" maxlength="18" autocomplete="off" placeholder="YOUR BRAND"><div><input class="vh" type="file" id="lb-logo" accept="image/png,image/svg+xml,image/webp,image/jpeg"><label class="filebtn" for="lb-logo">Use a logo file instead</label></div></div>
    <fieldset><legend>Carton</legend><div class="opts">${[["black", "Black", "#191a1d", "#fff"], ["red", "Red", "#c70a22", "#fff"], ["white", "White", "#f3f3f1", "#121315"], ["kraft", "Kraft", "#b98f62", "#17120c"]].map(([v, n, b, c], i) => `<button class="opt" type="button" data-box="${v}" aria-pressed="${!i}" style="--b:${b};--c:${c}">${n}</button>`).join("")}</div></fieldset>
    <fieldset><legend>Print colour</legend><div class="chips">${[["#e0112f", "Red"], ["#ffffff", "White"], ["#e8a317", "Gold"], ["#1f7ae0", "Blue"], ["#12a063", "Green"], ["#121315", "Black"]].map(([v, n], i) => `<button class="chip" type="button" data-ink="${v}" aria-label="${n}" aria-pressed="${!i}" style="background:${v}"></button>`).join("")}</div></fieldset>
    <fieldset><legend>Film on the roll</legend><div class="chips">${COLOURS.map(([v, n, , c], i) => `<button class="chip" type="button" data-roll="${v}" aria-label="${n}" aria-pressed="${v === "sapphire-blue"}" style="background:${c}"></button>`).join("")}</div></fieldset>
    <button class="btn p" type="submit">Add this design to my quote</button>
    <p class="note">A preview for discussion. Our team sends print-ready artwork for approval before production. Logo files stay in your browser.</p>
  </form></div></div></section>`;

export const process = () => `<ol class="steps">${[["Consultation", "Your market, your installers and the price point you sell at."], ["Samples", "Made to your thickness, finish and colour. You approve them first."], ["Production", "Coated and slit on our own lines, with checks at every stage."], ["Branding and packing", "Your logo on the liner and core, your boxes, labels and guides."], ["Delivery", "Sea, air, express or rail, with DDP to key regions."]].map(([a, b]) => `<li><h3>${a}</h3><p>${b}</p></li>`).join("")}</ol>`;

export const globe = (h, lead) => `<div class="gl"><div><h2 data-wipe>${h}</h2><p class="lead">${lead}</p><ul class="mk">${PINS.map((p) => `<li><b>${p[1]}</b><span>${p[4]}</span></li>`).join("")}</ul></div>
  ${stage("globe", "Globe with export routes from Qingyuan to Shanghai, Dubai, Riyadh, Iraq, Nairobi and Bangkok. Drag to turn it.", `data-pins='${JSON.stringify(PINS.map((p) => ({ id: p[0], name: p[1], lat: p[2], lng: p[3] })))}'`, PINS.map((p) => `<span class="pin-l" data-pin="${p[0]}" aria-hidden="true">${p[1]}</span>`).join(""))}</div>`;
export const freight = () => `<div class="three mt"><div><h3>Freight</h3><ul><li>Sea freight, full or part container</li><li>Air freight</li><li>Express: DHL, UPS, FedEx</li><li>Rail to Europe and Central Asia</li><li>DDP to the USA, Europe, Middle East and Southeast Asia</li></ul></div><div><h3>Documents</h3><ul><li>Commercial invoice and packing list</li><li>Bill of lading</li><li>Certificate of origin</li><li>MSDS, RoHS and REACH</li><li>ISO certificates and test reports</li></ul></div><div><h3>Packing</h3><ul><li>Thick paper cores</li><li>Protective film wrap</li><li>Anti-moisture treatment</li><li>Reinforced cartons</li><li>Palletised for bulk orders</li></ul></div></div>`;

const sel = (id, lab, opts) => `<div class="f"><label id="${id}-l" for="${id}">${lab}</label><select class="in" id="${id}" name="${id}" data-dd>${opts.map((o, i) => `<option value="${i ? esc(o) : ""}">${o}</option>`).join("")}</select></div>`;
export const quote = (tag = "h2", h = "Build your quote sheet", lead = "Set the rolls you want to price. We flag anything under the usual minimum, then you send the sheet to export sales on WhatsApp or by email.") => `<section class="qs sec" id="quote" aria-labelledby="q-t"><div class="wrap">${top(h, lead, "q-t", tag)}
  <form class="sheet" data-quote novalidate>
    <div class="sh"><img src="img/logo-word-light.webp" alt="Carlise" width="923" height="124"><p>Quote request<br><span class="mute" data-today></span></p></div>
    <div class="sb"><div><div data-rows>${LINES.map((l) => `<div class="qr" data-row="${l.id}"><b>${l.name}</b><p data-state>${l.min ? `Minimum ${l.moq}` : "Quoted per project"}</p><div class="st"><button type="button" data-d="-1" aria-label="Fewer: ${l.name}">−</button><input id="n-${l.id}" inputmode="numeric" type="number" min="0" step="${l.step}" value="0" aria-label="${l.name}, ${l.unit}"><button type="button" data-d="1" aria-label="More: ${l.name}">+</button></div></div>`).join("")}</div>
      <div class="sum" aria-live="polite"><p>Rolls<b data-sum="rolls">0</b></p><p>Film lines<b data-sum="lines">0</b></p><p>Longest production time<b data-sum="lead">Add a film</b></p></div></div>
    <div><div class="two"><div class="f"><label for="q-co">Company</label><input class="in" id="q-co" autocomplete="organization"></div><div class="f"><label for="q-ct">Country</label><input class="in" id="q-ct" autocomplete="country-name"></div></div>
      <div class="f"><label for="q-em">Work email</label><input class="in" id="q-em" type="email" autocomplete="email" placeholder="you@company.com" aria-describedby="q-err"><p class="err" id="q-err" hidden></p></div>
      ${sel("q-ty", "How you sell", ["Choose one", "Distributor or importer", "Private label brand", "Installer or detailing shop", "Glass or building contractor", "Something else"])}
      ${sel("q-dt", "Delivery terms", ["Not sure yet", "EXW, collect from factory", "FOB, Chinese port", "CIF, your port", "DDP, duties paid to your door"])}
      <div class="f"><label for="q-no">Notes</label><textarea class="in" id="q-no" placeholder="Colours, thickness, private label, dates"></textarea></div>
      <label class="ch"><input type="checkbox" id="q-kit"> Include a free sample kit (for distributors)</label>
      <div class="act"><a class="btn p" data-send="wa" href="https://wa.me/${S.wa}" target="_blank" rel="noopener">Send on WhatsApp</a><div class="row"><a class="lk" data-send="mail" href="mailto:${S.email}">Send by email</a><button class="lk" type="button" data-send="copy">Copy the text</button></div>
      <p class="say" data-say role="status"></p><p class="note">Goes to Carlise export sales: ${S.phone}, ${S.email}. Replies in English, usually within one working day (China time).</p></div></div></div>
  </form></div></section>`;

export const faq = (list = FAQ, h = "What buyers ask first", p = "Straight answers on orders, shipping and warranty.") => `<div class="fq"><div><h2 data-wipe>${h}</h2><p class="lead">${p}</p></div><div>${list.map(([q, a]) => `<details name="faq"><summary>${q}<span class="pm" aria-hidden="true"></span></summary><p>${a}</p></details>`).join("")}</div></div>`;

export function page({ file, title, desc, og, body, ld = [], preload = "" }) {
  const url = `${S.url}/${file === "index.html" ? "" : file}`, nav = NAV.map(([h, t]) => `<a href="${h}"${h === file ? ' aria-current="page"' : ""}>${t}</a>`).join("");
  const org = { "@context": "https://schema.org", "@type": "Organization", name: "Carlise", legalName: S.company, url: S.url + "/", logo: S.url + "/img/icon-512.png", email: S.email, telephone: S.tel, address: { "@type": "PostalAddress", streetAddress: "Building 28, Hongrun Valley Science and Technology Park, Qingcheng District", addressLocality: "Qingyuan", addressRegion: "Guangdong", addressCountry: "CN" }, sameAs: ["https://www.instagram.com/carliseppf", "https://www.youtube.com/@CARLISEPPF", "https://guangdongkalise.en.alibaba.com"] };
  return `<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">${file === "404.html" ? '\n<base href="/">\n<meta name="robots" content="noindex">' : ""}
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<script>(function(d){var t;try{t=localStorage.getItem("cl-theme")}catch(e){}d.dataset.theme=t||(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light");d.classList.add("js")})(document.documentElement)</script>
<meta name="theme-color" content="#d60826">
<meta property="og:type" content="website"><meta property="og:site_name" content="Carlise"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${S.url}/og/${og}.jpg?v=31"><meta property="og:image:secure_url" content="${S.url}/og/${og}.jpg?v=31"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(title)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${S.url}/og/${og}.jpg?v=31">
<link rel="icon" href="favicon.svg" type="image/svg+xml"><link rel="icon" href="favicon-32.png" sizes="32x32"><link rel="apple-touch-icon" href="apple-touch-icon.png"><link rel="manifest" href="site.webmanifest">
<link rel="preload" href="fonts/newsreader-display.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="fonts/mona-sans.woff2" as="font" type="font/woff2" crossorigin>${preload}
<link rel="stylesheet" href="css/site.css">
${[org, ...ld].map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join("\n")}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<p class="cb">Carlise concept by <a href="https://www.instagram.com/nexlyr.solution" target="_blank" rel="noopener">Nexlyr Solutions</a><span class="vs"><a href="${VER[file]?.[0] || "v1/index.html"}">V1</a><a href="${VER[file]?.[1] || "v2/index.html"}">V2</a><b aria-current="true">V3</b></span></p>
<header class="hd glass">
  <a class="logo" href="index.html" aria-label="Carlise home"><img class="l" src="img/logo-word-light.webp" alt="" width="923" height="124"><img class="d" src="img/logo-word-dark.webp" alt="" width="923" height="124"></a>
  <nav class="nav" aria-label="Main">${nav}</nav>
  <button class="lights" type="button" role="switch" aria-checked="false" data-theme-toggle><em>Lights</em><span class="vh">Light theme</span><i aria-hidden="true"><s></s><s></s><s></s></i></button>
  <a class="btn p qbtn" href="${file === "index.html" || file === "contact.html" ? "#quote" : "contact.html"}"><span>Quote sheet</span><b data-count aria-label="items on the sheet">0</b></a>
  <button class="burger" type="button" aria-expanded="false" aria-controls="mnav" aria-label="Open menu"><span></span><span></span></button>
  <nav class="mnav" id="mnav" aria-label="Mobile">${[["films.html", "Films", "PPF, colour, wrap and tint"], ["private-label.html", "Private label", "Your brand on our film"], ["distribution.html", "Distribution", "Stock it in your country"], ["factory.html", "Factory", "Lines, tests and visits"], ["contact.html", "Contact", "Prices, samples, sales"]].map(([h, t, d]) => `<a class="mi" href="${h}"${h === file ? ' aria-current="page"' : ""}><b>${t}</b><span>${d}</span></a>`).join("")}<div class="mf"><a class="btn p" href="${file === "index.html" || file === "contact.html" ? "#quote" : "contact.html"}">Quote sheet</a><a class="btn g" href="https://wa.me/${S.wa}" target="_blank" rel="noopener">WhatsApp</a></div></nav>
</header>
<main id="main">
${body}
</main>
<footer class="ft"><div class="wrap"><div class="fg">
  <div><a class="logo" href="index.html" aria-label="Carlise home"><img class="l" src="img/logo-word-light.webp" alt="" width="923" height="124" loading="lazy"><img class="d" src="img/logo-word-dark.webp" alt="" width="923" height="124" loading="lazy"></a><address>${S.address}</address></div>
  <nav class="fl" aria-label="Footer">${LINES.map((l) => `<a class="dt" href="films.html#${l.id}">${l.name}</a>`).join("")}${nav.replace(/<a href="films.html".*?<\/a>/, "").replace(/ aria-current="page"/g, "")}<a href="private-label.html#terms">Order terms</a><a href="contact.html">Contact</a><a class="dt" href="https://guangdongkalise.en.alibaba.com" target="_blank" rel="noopener">Alibaba</a><a href="https://www.instagram.com/carliseppf" target="_blank" rel="noopener">Instagram</a><a href="https://www.youtube.com/@CARLISEPPF" target="_blank" rel="noopener">YouTube</a></nav>
  <div class="fc"><a href="https://wa.me/${S.wa}" target="_blank" rel="noopener">${S.phone}</a><a href="mailto:${S.email}">${S.email}</a></div>
</div><div class="fb"><p>© <span data-year>2026</span> ${S.company}</p><p>Concept by <a href="https://www.instagram.com/nexlyr.solution" target="_blank" rel="noopener">Nexlyr Solutions</a></p><button type="button" data-ck-open>Cookie settings</button></div></div></footer>
<div class="dsk" data-desk><div class="dp glass" id="desk" role="dialog" aria-label="Export desk" aria-hidden="true"><div class="dh"><i aria-hidden="true"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M3 4h14v9.5H9.5L6 17v-3.5H3z"/></svg></i><p><b>Export desk</b><span data-clock></span></p><button class="dx" type="button" aria-label="Close"><svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4.5 4.5l9 9M13.5 4.5l-9 9"/></svg></button></div><div class="dl2" data-log data-lenis-prevent role="log"><p>Ask about orders, films or shipping. Answers here are automatic. For a person, use <a href="https://wa.me/${S.wa}" target="_blank" rel="noopener">WhatsApp</a>.</p></div><div class="dq" data-lenis-prevent>${[0, 1, 4, 3, 5, 2, 6, 8].map((i) => `<button type="button" data-ask="${i}">${DESK[i][0]}</button>`).join("")}</div><form class="df"><input type="text" aria-label="Your question" placeholder="Type a question" autocomplete="off" enterkeyhint="send" maxlength="160"><button type="submit" aria-label="Send"><svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14.5v-11M4.5 8L9 3.5 13.5 8"/></svg></button></form></div>
<button class="db glass" type="button" aria-expanded="false" aria-controls="desk" aria-label="Ask the export desk"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h14v9.5H9.5L6 17v-3.5H3z"/><path d="M6.5 7.5h7M6.5 10h4.5" stroke-linecap="round"/></svg><span>Ask the export desk</span></button></div>
<section class="ck glass" data-ck aria-label="Cookie consent"><p>We store your theme and quote sheet on this device. Analytics run only if you allow them.</p><fieldset hidden data-ck-set><label><input type="checkbox" checked disabled> Essential, always on</label><label><input type="checkbox" id="ck-an"> Analytics</label></fieldset><div class="row"><button class="btn p" type="button" data-ck-v="all">Accept</button><button class="btn g" type="button" data-ck-v="none">Reject</button><button class="btn g" type="button" data-ck-more>Settings</button></div></section>
<div class="toast glass" data-toast role="status"><span></span><a class="lk" href="${file === "index.html" || file === "contact.html" ? "#quote" : "contact.html"}">View sheet</a></div>
<script src="js/app.js" defer></script>
</body>
</html>`;
}

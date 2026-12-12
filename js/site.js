/* Carlise — shared site behaviour. No dependencies. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- config (edit these) ---------- */
  const CONFIG = {
    email: "Guangdongcalise@gmail.com",
    phone: "+86 139 2582 9220",
    // Paste a Formspree / Getform / Basin endpoint to receive form posts directly.
    // Left empty, forms open the visitor's email app with everything filled in.
    formEndpoint: "",
    // Analytics are injected only after consent. Example: "G-XXXXXXX"
    gaId: "",
  };
  window.CARLISE = CONFIG;

  document.querySelectorAll("[data-year]").forEach((n) => (n.textContent = new Date().getFullYear()));

  /* ---------- theme ---------- */
  const root = document.documentElement;
  function syncTheme() {
    const t = root.dataset.theme;
    $$("[data-theme-set]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.themeSet === t)));
  }
  function setTheme(t) {
    if (t === root.dataset.theme) return;
    const apply = () => { root.dataset.theme = t; store.set("cl-theme", t); syncTheme(); window.dispatchEvent(new CustomEvent("cl:theme", { detail: t })); };
    if (document.startViewTransition && !reduce) document.startViewTransition(apply); else apply();
  }
  $$("[data-theme-set]").forEach((b) => b.addEventListener("click", () => setTheme(b.dataset.themeSet)));
  syncTheme();

  /* ---------- Nexlyr bar ---------- */
  const nx = $("#nx");
  if (nx && sessionStorage.getItem("cl-nx") === "0") nx.classList.add("is-hidden");
  $("[data-nx-close]")?.addEventListener("click", () => { nx.classList.add("is-hidden"); try { sessionStorage.setItem("cl-nx", "0"); } catch {} });

  /* ---------- header ---------- */
  const hdr = $("#hdr");
  const onScroll = () => hdr && hdr.classList.toggle("is-scrolled", scrollY > 24);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // compact dropdown menu
  $$("[data-menu-btn]").forEach((btn) => {
    const menu = btn.nextElementSibling; const li = btn.parentElement; let t;
    const open = (v) => { btn.setAttribute("aria-expanded", String(v)); menu.classList.toggle("is-open", v); };
    const fine = matchMedia("(hover:hover)").matches;
    if (fine) {
      li.addEventListener("mouseenter", () => { clearTimeout(t); open(true); });
      li.addEventListener("mouseleave", () => { t = setTimeout(() => open(false), 140); });
    }
    btn.addEventListener("click", (e) => { if (!fine || btn.getAttribute("aria-expanded") === "false") { e.preventDefault(); open(btn.getAttribute("aria-expanded") !== "true"); } });
    btn.addEventListener("keydown", (e) => { if (e.key === "ArrowDown") { e.preventDefault(); open(true); menu.querySelector("a")?.focus(); } });
    menu.addEventListener("keydown", (e) => {
      const items = $$("a", menu); const i = items.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
      if (e.key === "Escape") { open(false); btn.focus(); }
    });
    li.addEventListener("focusout", (e) => { if (!li.contains(e.relatedTarget)) open(false); });
    document.addEventListener("click", (e) => { if (!li.contains(e.target)) open(false); });
  });

  // mobile small panel
  const burger = $(".burger"), mnav = $("#mnav");
  if (burger && mnav) {
    const set = (v) => { burger.setAttribute("aria-expanded", String(v)); burger.setAttribute("aria-label", v ? "Close menu" : "Open menu"); mnav.classList.toggle("is-open", v); };
    burger.addEventListener("click", () => set(burger.getAttribute("aria-expanded") !== "true"));
    document.addEventListener("click", (e) => { if (!mnav.contains(e.target) && !burger.contains(e.target)) set(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
    $$("a", mnav).forEach((a) => a.addEventListener("click", () => set(false)));
  }

  /* ---------- custom select (accessible listbox) ---------- */
  function makeSelect(el) {
    const btn = $(".select-btn", el), list = $(".select-list", el), val = $("[data-select-value]", el);
    const opts = $$("[role=option]", list); let active = Math.max(0, opts.findIndex((o) => o.getAttribute("aria-selected") === "true"));
    const input = el.querySelector("input[type=hidden]");
    const open = (v) => { el.classList.toggle("is-open", v); btn.setAttribute("aria-expanded", String(v)); if (v) { mark(active); list.focus({ preventScroll: true }); } };
    const mark = (i) => { opts.forEach((o, j) => o.classList.toggle("is-active", j === i)); active = i; opts[i]?.scrollIntoView({ block: "nearest" }); };
    const choose = (i) => {
      opts.forEach((o, j) => o.setAttribute("aria-selected", String(j === i)));
      val.textContent = opts[i].textContent; if (input) input.value = opts[i].dataset.value;
      el.dataset.value = opts[i].dataset.value; el.classList.remove("is-invalid"); el.closest(".field")?.classList.remove("is-invalid");
      el.dispatchEvent(new CustomEvent("change", { detail: opts[i].dataset.value })); open(false); btn.focus();
    };
    btn.addEventListener("click", () => open(!el.classList.contains("is-open")));
    btn.addEventListener("keydown", (e) => { if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); open(true); } });
    list.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); mark(Math.min(opts.length - 1, active + 1)); }
      else if (e.key === "ArrowUp") { e.preventDefault(); mark(Math.max(0, active - 1)); }
      else if (e.key === "Home") { e.preventDefault(); mark(0); }
      else if (e.key === "End") { e.preventDefault(); mark(opts.length - 1); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(active); }
      else if (e.key === "Escape" || e.key === "Tab") { open(false); btn.focus(); }
    });
    opts.forEach((o, i) => { o.addEventListener("click", () => choose(i)); o.addEventListener("mousemove", () => mark(i)); });
    document.addEventListener("click", (e) => { if (!el.contains(e.target)) open(false); });
    el.setValue = (v) => { const i = opts.findIndex((o) => o.dataset.value === v); if (i > -1) { opts.forEach((o, j) => o.setAttribute("aria-selected", String(j === i))); val.textContent = opts[i].textContent; if (input) input.value = v; el.dataset.value = v; active = i; } };
  }
  $$("[data-select]").forEach(makeSelect);

  /* ---------- colour lab ---------- */
  const finish = $("#finish-select");
  finish?.addEventListener("change", (e) => {
    $$(".roll").forEach((r) => r.classList.toggle("is-hidden", e.detail !== "all" && r.dataset.finish !== e.detail));
  });
  const canHover = matchMedia("(hover:hover)").matches;
  $$(".roll").forEach((r) => {
    const v = $("video", r);
    const play = () => { if (reduce) return; if (!v.src) v.src = v.dataset.src; v.play().then(() => r.classList.add("is-play")).catch(() => {}); };
    const stop = () => { r.classList.remove("is-play"); v.pause(); };
    if (canHover) { r.addEventListener("mouseenter", play); r.addEventListener("mouseleave", stop); }
  });
  $$("[data-try]").forEach((b) => b.addEventListener("click", () => {
    const carUi = $("[data-car-ui]");
    if (carUi) { carUi.querySelector(`[data-car-color="${b.dataset.try}"]`)?.click(); ($("#car") || carUi).scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }); }
    else { window.dispatchEvent(new CustomEvent("cl:color", { detail: b.dataset.try })); $("#roll")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); }
  }));

  /* ---------- 3D car controls ---------- */
  $$("[data-car-ui]").forEach((ui) => {
    const scope = ui.closest("[data-car-scope]") || document;
    const host = $("[data-car]", scope); if (!host) return;
    const send = (k, v) => { host.dataset[k] = v; if (host.dataset.ready) host.dispatchEvent(new CustomEvent("car:" + k, { detail: v })); };
    const group = (sel, k, after) => $$(sel, ui).forEach((b) => b.addEventListener("click", () => {
      $$(sel, ui).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      const v = b.getAttribute(sel.slice(1, -1)); send(k, v); after && after(b, v);
    }));
    group("[data-car-color]", "color", (b) => {
      $$("[data-car-name]", scope).forEach((n) => (n.textContent = b.dataset.name));
      $$("[data-car-label]", scope).forEach((n) => (n.textContent = `${b.dataset.label}, 1.52 × 15 m`));
      $$("[data-car-order]", scope).forEach((a) => (a.href = `contact.html?topic=catalogue&colour=${encodeURIComponent(b.dataset.name)}`));
      const w = $("[data-car-word]", scope); if (w) { w.classList.add("is-swap"); setTimeout(() => { w.textContent = b.dataset.name.toUpperCase(); w.style.setProperty("--n", b.dataset.name.length); w.classList.remove("is-swap"); }, 240); }
    });
    group("[data-car-finish]", "finish", (b, v) => $$("[data-car-fin]", scope).forEach((n) => (n.textContent = b.textContent)));
    group("[data-car-tint]", "tint", (b) => $$("[data-car-vlt]", scope).forEach((n) => (n.textContent = b.textContent + " VLT")));
    group("[data-car-view]", "view");
    host.addEventListener("car:ready", () => { ["color", "finish", "tint"].forEach((k) => host.dataset[k] && host.dispatchEvent(new CustomEvent("car:" + k, { detail: host.dataset[k] }))); });
  });
  // preselect colour from ?colour= on studio page
  const qc = new URLSearchParams(location.search).get("colour");
  if (qc) $$("[data-car-color]").find((b) => b.dataset.name.toLowerCase() === qc.toLowerCase() || b.dataset.carColor === qc)?.click();

  /* ---------- hero dial (UI side; 3D listens to cl:color) ---------- */
  const sw = $$(".swatches .swatch");
  if (sw.length) {
    let idx = 0; const word = $("#hero-word"), nm = $("#dial-name"), lb = $("#dial-label");
    const select = (i, fromEvent) => {
      idx = (i + sw.length) % sw.length; const s = sw[idx];
      sw.forEach((b, j) => b.setAttribute("aria-pressed", String(j === idx)));
      nm.textContent = s.dataset.name; lb.textContent = `${s.dataset.label}, 1.52 × 15 m roll`;
      if (word) { word.classList.add("is-swap"); setTimeout(() => { word.textContent = s.dataset.name.toUpperCase(); word.style.setProperty("--n", s.dataset.name.length); word.classList.remove("is-swap"); }, 260); }
      if (!fromEvent) window.dispatchEvent(new CustomEvent("cl:color", { detail: s.dataset.id, bubbles: false }));
    };
    sw.forEach((b, i) => b.addEventListener("click", () => select(i)));
    $$("[data-dial]").forEach((b) => b.addEventListener("click", () => select(idx + Number(b.dataset.dial))));
    window.addEventListener("cl:color", (e) => { const i = sw.findIndex((b) => b.dataset.id === e.detail); if (i > -1 && i !== idx) select(i, true); });
    window.CARLISE_SWATCHES = sw;
  }

  /* ---------- in-view helpers ---------- */
  const io = new IntersectionObserver((ents) => ents.forEach((en) => {
    const el = en.target;
    if (el.matches("[data-gauge]") && en.isIntersecting) { el.classList.add("is-in"); io.unobserve(el); }
    if (el.matches(".clip-media video, .expo-media video, video.auto")) {
      if (en.isIntersecting && !reduce && !el.dataset.paused) { if (!el.src) el.src = el.dataset.src; el.play().catch(() => {}); }
      else el.pause();
    }
  }), { threshold: 0.35 });
  $$("[data-gauge]").forEach((g) => io.observe(g));
  $$(".clip-media video, .expo-media video, video.auto").forEach((v) => io.observe(v));
  $$(".clip-media .pp").forEach((b) => b.addEventListener("click", () => {
    const v = b.parentElement.querySelector("video");
    if (v.paused) { if (!v.src) v.src = v.dataset.src; v.play(); delete v.dataset.paused; b.innerHTML = '<svg><use href="#i-pause"/></svg>'; b.setAttribute("aria-label", "Pause video"); }
    else { v.pause(); v.dataset.paused = "1"; b.innerHTML = '<svg><use href="#i-play"/></svg>'; b.setAttribute("aria-label", "Play video"); }
  }));
  if (reduce) $$(".clip-media .pp").forEach((b) => { b.innerHTML = '<svg><use href="#i-play"/></svg>'; b.setAttribute("aria-label", "Play video"); b.previousElementSibling.dataset.paused = "1"; });

  /* ---------- cookie consent ---------- */
  const ck = $("#cookie");
  function loadAnalytics() {
    if (!CONFIG.gaId || window.__ga) return; window.__ga = 1;
    const s = document.createElement("script"); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${CONFIG.gaId}`; document.head.appendChild(s);
    window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); }; gtag("js", new Date()); gtag("config", CONFIG.gaId, { anonymize_ip: true });
  }
  function saveConsent(c) { store.set("cl-consent", JSON.stringify({ ...c, t: Date.now() })); ck.classList.remove("is-open", "show-prefs"); document.body.classList.remove("cookie-open"); if (c.analytics) loadAnalytics(); }
  if (ck) {
    const saved = (() => { try { return JSON.parse(store.get("cl-consent")); } catch { return null; } })();
    if (!saved) setTimeout(() => { ck.classList.add("is-open"); document.body.classList.add("cookie-open"); }, 1800);
    else if (saved.analytics) loadAnalytics();
    $$("[data-ck]", ck).forEach((b) => b.addEventListener("click", () => {
      const a = b.dataset.ck;
      if (a === "accept") saveConsent({ analytics: true, marketing: true });
      if (a === "reject") saveConsent({ analytics: false, marketing: false });
      if (a === "settings") {
        if (ck.classList.contains("show-prefs")) saveConsent({ analytics: $("#ck-an").checked, marketing: $("#ck-mk").checked });
        else { ck.classList.add("show-prefs"); b.textContent = "Save choices"; }
      }
    }));
    $$("[data-cookie-open]").forEach((a) => a.addEventListener("click", (e) => {
      e.preventDefault(); const s = (() => { try { return JSON.parse(store.get("cl-consent")); } catch { return null; } })();
      $("#ck-an").checked = !!s?.analytics; $("#ck-mk").checked = !!s?.marketing; ck.classList.add("is-open", "show-prefs"); $("[data-ck=settings]", ck).textContent = "Save choices";
    }));
  }

  /* ---------- chatbot ---------- */
  const fab = $(".bot-fab"), bot = $("#bot"), log = $("#bot-log"), quick = $("#bot-quick"), form = $("#bot-f"), input = $("#bot-in");
  const mail = (subj) => `mailto:${CONFIG.email}?subject=${encodeURIComponent(subj)}`;
  const KB = [
    { k: ["moq", "minimum", "min order", "how many rolls", "one roll", "1 roll"], a: "Stock colour PPF can ship from a single roll. Production runs start at 5–10 rolls for PPF and 10–20 rolls for wrap film and window tint. Custom colours depend on the spec." },
    { k: ["lead", "production time", "how long", "days", "delivery time"], a: "Production lead times: wrap film 3–7 days, PPF 5–12 days, window tint 5–10 days. Shipping time depends on the route you choose." },
    { k: ["warranty", "guarantee", "yellow"], a: "PPF carries 5–10 years depending on the line (our top clear TPU has 10 years, non-yellowing). Window tint 3–7 years, wrap film 1–3 years. Damaged or defective rolls are replaced or refunded." },
    { k: ["ship", "ddp", "freight", "sea", "air", "dhl", "fedex", "ups", "rail", "container"], a: "We ship by sea (FCL or LCL), air, express (DHL, UPS, FedEx) and rail. DDP, duties paid to your door, is available to the USA, Europe, the Middle East and Southeast Asia." },
    { k: ["sample", "swatch", "book", "catalog", "catalogue"], a: `Free sample kits are available for distributors, and the swatch book comes as Book A + Book B in one box. <a href="contact.html?topic=swatch">Request it here</a>.` },
    { k: ["oem", "odm", "private label", "logo", "brand", "white label", "packaging"], a: `Yes. We print your logo on the liner or core, make your boxes and labels, match colours and supply test reports. <a href="oem-odm.html">See how OEM orders work</a>.` },
    { k: ["colour", "color", "red", "blue", "purple", "grey", "gray", "chameleon", "gold", "green", "orange", "yellow", "tiffany", "nardo"], a: `Stock colour PPF includes Ferrari Red, Midnight Purple, Nardo Grey, Sapphire Blue, Chameleon, Emerald Green, Champagne Gold, McLaren Orange, Sunflower Yellow and Tiffany Blue, plus more in the swatch book. <a href="index.html#colours">Browse the colours</a>.` },
    { k: ["thick", "mil", "micron", "tpu", "material", "lubrizol"], a: "Clear PPF comes in 6, 7.5, 8 and 10 mil on a premium aliphatic TPU base with a self-healing, hydrophobic top coat. Colour PPF rolls are 1.52 × 15 m." },
    { k: ["price", "cost", "quote", "how much", "pricing"], a: `Prices depend on the film, quantity and destination, so our export team quotes each order. <a href="contact.html?topic=catalogue">Ask for the price list</a> and Kitty will reply by email.` },
    { k: ["certif", "iso", "sgs", "reach", "rohs", "msds", "document"], a: "We work under an ISO quality system with SGS testing. Shipments come with invoice, packing list, B/L, certificate of origin, MSDS, RoHS, REACH, ISO certificates and test reports." },
    { k: ["tint", "window", "ceramic", "vlt", "heat"], a: "Window tint comes in dyed, carbon, ceramic and nano-ceramic IR, from 5% to 70% VLT, with 3–7 year warranties. Architectural films cover solar control, privacy, frosted and mirror." },
    { k: ["contact", "email", "phone", "whatsapp", "call", "talk", "human", "kitty", "sales"], a: `Email <a href="${mail("Enquiry from website")}">${CONFIG.email}</a> or call <a href="tel:+8613925829220">${CONFIG.phone}</a>. Or use the <a href="contact.html">contact form</a> and Kitty from export sales will reply.` },
    { k: ["where", "address", "factory", "located", "visit", "china", "qingyuan"], a: `Our factory is in Building 28, Hongrun Valley Science and Technology Park, Qingcheng District, Qingyuan, Guangdong. Visits are welcome by appointment. <a href="about.html">See the factory</a>.` },
    { k: ["install", "heat gun", "how to", "apply", "instructions"], a: "Every order can include install guides and videos, heat-gun temperature guidance and tool recommendations. Store rolls at 18–28°C, away from sunlight." },
    { k: ["hello", "hi", "hey", "salam", "assalam"], a: "Hello. Ask me about MOQ, lead times, colours, warranty, shipping or OEM, and I'll answer straight away." },
  ];
  const QUICK = ["What's the MOQ?", "Lead times", "Warranty", "Shipping and DDP", "OEM / private label", "Get prices"];
  function add(text, who = "b") { const m = document.createElement("div"); m.className = `msg ${who}`; m.innerHTML = text; log.appendChild(m); log.scrollTop = log.scrollHeight; return m; }
  function answer(q) {
    const s = q.toLowerCase(); let best = null, score = 0;
    KB.forEach((e) => { const n = e.k.reduce((a, k) => a + (s.includes(k) ? k.length : 0), 0); if (n > score) { score = n; best = e; } });
    return best ? best.a : `I don't have an exact answer for that. Kitty from export sales can help: <a href="${mail("Question: " + q.slice(0, 60))}">email the team</a> or use the <a href="contact.html">contact form</a>.`;
  }
  function ask(q) {
    if (!q.trim()) return; add(q.replace(/</g, "&lt;"), "u"); input.value = "";
    const t = add("<i></i><i></i><i></i>"); t.classList.add("typing");
    setTimeout(() => { t.remove(); add(answer(q)); }, reduce ? 50 : 650);
  }
  let started = false;
  function openBot(v) {
    bot.classList.toggle("is-open", v); fab.setAttribute("aria-expanded", String(v)); fab.classList.add("seen"); store.set("cl-bot-seen", "1");
    if (v && !started) {
      started = true; add("Hi, I'm the Carlise assistant. I can answer questions about MOQ, colours, lead times, warranty, shipping and OEM orders.");
      QUICK.forEach((q) => { const b = document.createElement("button"); b.type = "button"; b.textContent = q; b.onclick = () => ask(q); quick.appendChild(b); });
    }
    if (v) setTimeout(() => input.focus({ preventScroll: true }), 250);
  }
  if (fab && bot) {
    if (store.get("cl-bot-seen")) fab.classList.add("seen");
    fab.addEventListener("click", () => openBot(!bot.classList.contains("is-open")));
    $("[data-bot-close]")?.addEventListener("click", () => { openBot(false); fab.focus(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && bot.classList.contains("is-open")) { openBot(false); fab.focus(); } });
    form.addEventListener("submit", (e) => { e.preventDefault(); ask(input.value); });
  }

  /* ---------- forms ---------- */
  $$("form[data-form]").forEach((f) => {
    const params = new URLSearchParams(location.search);
    const topic = params.get("topic"); const sel = $("#topic-select", f);
    if (topic && sel?.setValue) sel.setValue(topic);
    const col = params.get("colour"), msg = $("textarea", f); if (col && msg && !msg.value) msg.value = `I'm interested in ${col} colour PPF. `;
    f.addEventListener("submit", async (e) => {
      e.preventDefault(); let ok = true;
      $$("[required]", f).forEach((i) => {
        const field = i.closest(".field") || i.closest(".check"); let valid = i.type === "checkbox" ? i.checked : i.value.trim() !== "";
        if (valid && i.type === "email") valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(i.value.trim());
        field?.classList.toggle("is-invalid", !valid); if (!valid) ok = false;
      });
      $$("[data-select][data-required]", f).forEach((s) => { const v = !!s.dataset.value; s.classList.toggle("is-invalid", !v); s.closest(".field")?.classList.toggle("is-invalid", !v); if (!v) ok = false; });
      if (!ok) { f.querySelector(".is-invalid input, .is-invalid textarea, .is-invalid .select-btn")?.focus(); return; }
      const data = Object.fromEntries(new FormData(f).entries());
      $$("[data-select]", f).forEach((s) => (data[s.dataset.name || "select"] = $("[data-select-value]", s).textContent));
      const btn = f.querySelector("[type=submit]"); btn.setAttribute("aria-busy", "true"); const label = btn.innerHTML; btn.textContent = "Sending…";
      try {
        if (CONFIG.formEndpoint) {
          const r = await fetch(CONFIG.formEndpoint, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify(data) });
          if (!r.ok) throw new Error("Server returned " + r.status);
        } else {
          const body = Object.entries(data).filter(([k]) => k !== "consent").map(([k, v]) => `${k}: ${v}`).join("\n");
          location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(`${data.topic || "Website enquiry"} from ${data.name || ""}`)}&body=${encodeURIComponent(body)}`;
        }
        f.classList.add("is-sent"); f.nextElementSibling?.focus?.();
      } catch (err) {
        const n = $(".form-err", f); if (n) { n.hidden = false; n.textContent = `The message didn't send (${err.message}). Email ${CONFIG.email} directly and we'll reply the same way.`; }
      } finally { btn.removeAttribute("aria-busy"); btn.innerHTML = label; }
    });
    $$("input, textarea", f).forEach((i) => i.addEventListener("input", () => (i.closest(".field") || i.closest(".check"))?.classList.remove("is-invalid")));
  });

  /* ---------- load choreography ---------- */
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add("is-loaded")));
})();

/* ---------- scroll story (pinned chapters) ---------- */
(() => {
  const st = document.querySelector(".story"); if (!st) return;
  const frame = st.querySelector(".story-frame"), chs = [...st.querySelectorAll(".ch")], scs = [...st.querySelectorAll(".sc")], dots = [...st.querySelectorAll(".story-dots li")];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let cur = 0, ticking = false;
  function update() {
    ticking = false;
    const r = st.getBoundingClientRect(), total = st.offsetHeight - innerHeight;
    const p = Math.min(1, Math.max(0, -r.top / total));
    // frame opens from an inset card to full bleed during the first 18%
    const open = Math.min(1, Math.max(0, (innerHeight - r.top) / innerHeight));
    const inset = (1 - open) * 12;
    if (!reduce) frame.style.clipPath = `inset(${inset}% ${inset * 1.4}% ${inset}% ${inset * 1.4}% round 14px)`;
    const i = Math.min(chs.length - 1, Math.floor(p * chs.length * 0.999));
    if (i !== cur) { cur = i; [chs, scs, dots].forEach((set) => set.forEach((el, j) => el.classList.toggle("is-on", j === i))); }
  }
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener("resize", update); update();
})();

/* ---------- spec launch counter (scroll-driven) ---------- */
(() => {
  const sec = document.querySelector(".launch"); if (!sec) return;
  const S = [
    { label: "(01) Clear TPU", num: 7.5, dec: 1, unit: "mil", key: "Film thickness", red: "6, 8 and 10 mil on request" },
    { label: "(02) Warranty", num: 10, dec: 0, unit: "yrs", key: "Clear PPF warranty", red: "Non-yellowing, self-healing" },
    { label: "(03) Colour PPF", num: 15, dec: 0, unit: "m", key: "Roll length", red: "1.52 m wide, ships from 1 roll" },
    { label: "(04) Export", num: 50, dec: 0, unit: "+", key: "Countries supplied", red: "DDP to USA, EU, ME and SEA" },
  ];
  const q = (s) => sec.querySelector(s);
  const el = { label: q("[data-l-label]"), num: q("[data-l-num]"), unit: q("[data-l-unit]"), key: q("[data-l-key]"), red: q("[data-l-red]"), bar: q("[data-l-bar]"), step: q("[data-l-step]") };
  const bgs = [...sec.querySelectorAll(".lb")];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let cur = -1, tick = false;
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  function update() {
    tick = false;
    const r = sec.getBoundingClientRect(), total = sec.offsetHeight - innerHeight;
    const p = Math.min(0.9999, Math.max(0, -r.top / total));
    const i = Math.floor(p * S.length), local = p * S.length - i, s = S[i];
    if (i !== cur) {
      cur = i; el.label.textContent = s.label; el.unit.textContent = s.unit; el.key.textContent = s.key; el.red.textContent = s.red;
      el.step.textContent = `0${i + 1} / 0${S.length}`; bgs.forEach((b, j) => b.classList.toggle("is-on", j === i));
    }
    const k = reduce ? 1 : ease(Math.min(1, local / 0.55));
    el.num.textContent = (s.num * k).toFixed(s.dec);
    el.bar.style.width = (p * 100).toFixed(2) + "%";
  }
  addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener("resize", update); update();
})();

/* ---------- before / after slider ---------- */
document.querySelectorAll("[data-ba]").forEach((ba) => {
  const r = ba.querySelector(".ba-range");
  const set = (v) => ba.style.setProperty("--x", v + "%");
  r.addEventListener("input", () => set(r.value));
  // gentle hint on first view
  const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; let t0; const run = (t) => { t0 ??= t; const k = (t - t0) / 1600; if (k > 1 || r.dataset.touched) return; const v = 50 + Math.sin(k * Math.PI * 2) * 18; set(v); r.value = v; requestAnimationFrame(run); }; requestAnimationFrame(run); }, { threshold: 0.6 });
  io.observe(ba); r.addEventListener("pointerdown", () => (r.dataset.touched = 1));
});

/* ---------- scroll-scrubbed image sequences ---------- */
document.querySelectorAll("[data-scrub]").forEach((cv) => {
  const base = cv.dataset.scrub, n = +cv.dataset.frames, ctx = cv.getContext("2d"), imgs = new Array(n);
  const host = cv.closest(".pinscrub") || cv.closest(".sec") || cv.parentElement;
  const card = cv.parentElement; let last = -1, started = false;
  const load = (i) => { if (imgs[i]) return imgs[i]; const im = new Image(); im.decoding = "async"; im.src = `${base}${String(i + 1).padStart(3, "0")}.webp`; imgs[i] = im; return im; };
  function draw(i) {
    const im = load(i); if (!im.complete || !im.naturalWidth) { im.onload = () => { if (i === last) draw(i); }; return; }
    const W = cv.clientWidth * Math.min(devicePixelRatio, 2), H = cv.clientHeight * Math.min(devicePixelRatio, 2);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const s = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); card.classList.add("is-live");
  }
  function update() {
    const r = host.getBoundingClientRect(), pinned = host.classList.contains("pinscrub");
    const p = pinned ? -r.top / (host.offsetHeight - innerHeight) : 1 - (r.bottom) / (innerHeight + r.height);
    const i = Math.round(Math.min(1, Math.max(0, p)) * (n - 1));
    if (i !== last) { last = i; draw(i); }
  }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !started) { started = true; for (let i = 0; i < n; i += 1) setTimeout(() => load(i), i * 25); }
  }, { rootMargin: "600px" }).observe(host);
  let tk = false; addEventListener("scroll", () => { if (!tk) { tk = true; requestAnimationFrame(() => { tk = false; update(); }); } }, { passive: true });
  addEventListener("resize", () => { last = -1; update(); });
});

/* ---------- reveals and parallax on every page ---------- */
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const pick = (sel, kind) => document.querySelectorAll(sel).forEach((el, i) => { if (!el.closest(".cstory,.cine,.launch,.hero")) { el.setAttribute("data-rv", kind || ""); el.style.setProperty("--i", i % 6); } });
  pick(".sec-head .h2, .split .h2, .cta .h2", "line");
  pick(".bc, .gb, .ask, .sec-head .lead, .range-row, .panel, .clip, .roll, .step, .custom > div, .mlist li, .faq details, .book-facts > div, .gauge, .partner, .layer-list li, .table tr, .dtable tbody tr, .chips, .look-head");
  pick(".cat-media figure, .lk, .layers-stage, .ba, .scrub-card, .story-media .fig, .split > .fig, .expo, .car-sec .car-host", "clip");
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; const t = e.target; (t.__rv || [t]).forEach((x) => x.classList.add("in")); io.unobserve(t); }), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  document.querySelectorAll("[data-rv]").forEach((el) => {
    if (el.dataset.rv === "line") { const host = el.parentElement; (host.__rv = host.__rv || []).push(el); io.observe(host); } // clipped elements never report as visible; watch the parent
    else io.observe(el);
  });
  // light parallax on photos
  const par = [...document.querySelectorAll(".cat-media figure img, .lk img, .story-media .fig img, .collage img, .phero-fig img")];
  let tk = false;
  const run = () => { tk = false; const vh = innerHeight; for (const im of par) { const r = im.parentElement.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) continue; const k = (r.top + r.height / 2 - vh / 2) / vh; im.style.transform = `translateY(${(k * -6).toFixed(2)}%) scale(1.12)`; } };
  addEventListener("scroll", () => { if (!tk) { tk = true; requestAnimationFrame(run); } }, { passive: true }); run();
})();

/* ---------- photo film hero: continuous push-in + dissolves ---------- */
(() => {
  const sec = document.querySelector("[data-pfilm]"); if (!sec) return;
  const frames = [...sec.querySelectorAll(".pf")], imgs = frames.map((f) => f.querySelector("img"));
  const copies = [...sec.querySelectorAll(".pf-copy")], ticks = [...sec.querySelectorAll(".pf-ticks i")], count = sec.querySelector("[data-pf-count]");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const N = frames.length; let target = 0, p = 0, cur = -1, raf = 0;
  const read = () => { const r = sec.getBoundingClientRect(); target = Math.min(1, Math.max(0, -r.top / (sec.offsetHeight - innerHeight))); if (!raf) raf = requestAnimationFrame(tick); };
  function tick() {
    raf = 0; p += (target - p) * (reduce ? 1 : 0.14); if (Math.abs(target - p) > 0.0004) raf = requestAnimationFrame(tick);
    const x = p * N, i = Math.min(N - 1, Math.floor(x)), t = x - i;           // shot i, local progress t
    const fade = 0.32;                                                          // last 32% of each shot dissolves into the next
    frames.forEach((f, j) => {
      let o = 0;
      if (j === i) o = i === N - 1 ? 1 : 1 - Math.max(0, (t - (1 - fade)) / fade);
      else if (j === i + 1) o = Math.max(0, (t - (1 - fade)) / fade);
      f.style.opacity = o.toFixed(3);
      if (o > 0) {
        const local = j === i ? t : t - 1;                                     // keeps pushing in across the dissolve
        const s = 1.04 + (local + 0.35) * 0.16;
        imgs[j].style.transform = `scale(${s.toFixed(4)}) translate3d(0,${(-local * 1.2).toFixed(2)}%,0)`;
      }
    });
    const step = copies.reduce((a, c, k) => (p >= +c.dataset.from ? k : a), 0);
    if (step !== cur) { cur = step; copies.forEach((c, k) => c.classList.toggle("is-on", k === step)); count.textContent = `0${Math.min(N, step + 1)} / 0${N}`; }
    ticks.forEach((tk, k) => tk.style.setProperty("--f", Math.min(1, Math.max(0, x - k)).toFixed(3)));
  }
  addEventListener("scroll", read, { passive: true }); addEventListener("resize", read); read(); tick();
})();

/* ---------- pinned OEM process ---------- */
(() => {
  const sec = document.querySelector("[data-proc]"); if (!sec) return;
  const pms = [...sec.querySelectorAll(".pm")], ps = [...sec.querySelectorAll(".ps")], num = sec.querySelector("[data-pnum]"), line = sec.querySelector("[data-pline]");
  let cur = -1, tk = false;
  const up = () => { tk = false; const r = sec.getBoundingClientRect(), p = Math.min(0.9999, Math.max(0, -r.top / (sec.offsetHeight - innerHeight))); const i = Math.floor(p * ps.length);
    if (i !== cur) { cur = i; pms.forEach((m, j) => m.classList.toggle("is-on", j === i)); ps.forEach((s, j) => s.classList.toggle("is-on", j === i)); num.textContent = String(i + 1).padStart(2, "0"); }
    line.style.transform = `scaleY(${p.toFixed(4)})`; };
  addEventListener("scroll", () => { if (!tk) { tk = true; requestAnimationFrame(up); } }, { passive: true }); up();
})();

/* ---------- world map: legend, hover, route draw, counters ---------- */
(() => {
  const gb = document.querySelector(".gbento"); if (!gb) return;
  const tpl = gb.querySelector("[data-legend-src]"), legend = gb.querySelector("[data-legend]");
  if (tpl && legend) legend.innerHTML = tpl.innerHTML;
  const hot = (id, v) => gb.querySelectorAll(`[data-pin="${id}"]`).forEach((el) => el.classList.toggle("is-hot", v));
  gb.querySelectorAll("[data-pin]").forEach((el) => { el.addEventListener("mouseenter", () => hot(el.dataset.pin, true)); el.addEventListener("mouseleave", () => hot(el.dataset.pin, false)); });
  const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); gb.classList.add("in");
    gb.querySelectorAll("[data-count-to]").forEach((n) => { const to = +n.dataset.countTo, plain = n.hasAttribute("data-plain"), from = plain ? to - 18 : 0, t0 = performance.now();
      const step = (t) => { const k = Math.min(1, (t - t0) / 1400), e2 = 1 - Math.pow(1 - k, 3); n.textContent = Math.round(from + (to - from) * e2); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); });
  }, { threshold: 0.25 });
  io.observe(gb);
})();

/* ---------- open the assistant from page buttons; prefill contact email ---------- */
document.querySelectorAll("[data-open-bot]").forEach((b) => b.addEventListener("click", () => { const f = document.querySelector(".bot-fab"); if (f && f.getAttribute("aria-expanded") !== "true") f.click(); }));
(() => { const em = new URLSearchParams(location.search).get("email"), i = document.getElementById("f-email"); if (em && i && !i.value) i.value = em; })();

/* Button labels: wrap the text so it can roll; buttons lean toward the cursor */
(() => {
  const wrap = (b) => {
    if (b.querySelector(".bt")) return;
    const t = [...b.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
    if (!t.length) return;
    const label = t.map((n) => n.textContent).join(" ").replace(/\s+/g, " ").trim();
    const s = document.createElement("span"); s.className = "bt"; s.dataset.l = label;
    const a = document.createElement("span"); a.className = "bt-a"; a.textContent = label; s.appendChild(a);
    t[0].replaceWith(s); t.slice(1).forEach((n) => n.remove());
  };
  const all = () => document.querySelectorAll(".btn").forEach(wrap);
  let pend = 0;
  all(); new MutationObserver((ms) => { if (pend || !ms.some((m) => [...m.addedNodes].some((n) => n.nodeType === 1))) return; pend = setTimeout(() => { pend = 0; all(); }, 150); }).observe(document.body, { childList: true, subtree: true });
  if (!matchMedia("(hover:hover) and (pointer:fine)").matches || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  document.addEventListener("pointermove", (e) => {
    const b = e.target.closest && e.target.closest(".btn"); if (!b) return;
    const r = b.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    b.style.translate = `${(dx * 0.14).toFixed(1)}px ${(dy * 0.22).toFixed(1)}px`;
  }, { passive: true });
  document.addEventListener("pointerout", (e) => { const b = e.target.closest && e.target.closest(".btn"); if (b && !b.contains(e.relatedTarget)) b.style.translate = ""; }, { passive: true });
})();

/* Smooth scrolling: wheel and trackpad glide instead of stepping (touch stays native) */
(() => {
  if (!window.Lenis || matchMedia("(prefers-reduced-motion:reduce)").matches || !matchMedia("(pointer:fine)").matches) return;
  const lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 0.95, smoothWheel: true, anchors: { offset: -90 } });
  window.__lenis = lenis;
  document.documentElement.classList.add("has-lenis");
  document.querySelectorAll(".bot-log,.bot,.mnav,.dd-menu,.cs-list,[data-scroll-lock],.layer-list").forEach((e) => e.setAttribute("data-lenis-prevent", ""));
  const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
})();

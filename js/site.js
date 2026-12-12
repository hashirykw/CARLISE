/* Carlise B2B site: shared behaviour. No dependencies. Built by Nexlyr Solutions. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- settings (edit these) ---------- */
  const CONFIG = {
    email: "Guangdongcalise@gmail.com",
    phone: "+86 139 2582 9220",
    // Paste a Formspree / Getform / Basin endpoint to receive quote requests directly.
    // Left empty, the form opens the visitor's email app with everything filled in.
    formEndpoint: "",
    // Google Analytics ID, e.g. "G-XXXXXXX". Loaded only after cookie consent.
    gaId: "",
  };
  window.CARLISE = CONFIG;
  const mail = (subject, body = "") => `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}${body ? "&body=" + encodeURIComponent(body) : ""}`;

  $$("[data-year]").forEach((n) => (n.textContent = new Date().getFullYear()));

  /* ---------- theme ---------- */
  const root = document.documentElement;
  const themeBtns = $$("[data-theme-toggle]");
  const syncTheme = () => themeBtns.forEach((b) => b.setAttribute("aria-label", root.dataset.theme === "dark" ? "Switch to light theme" : "Switch to dark theme"));
  syncTheme();
  themeBtns.forEach((b) => b.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    store.set("cl-theme", root.dataset.theme); syncTheme();
  }));

  /* ---------- Nexlyr bar ---------- */
  const nx = $("#nx");
  if (nx) {
    if (store.get("cl-nx-hidden")) nx.classList.add("is-hidden");
    $("[data-nx-close]", nx)?.addEventListener("click", () => { nx.classList.add("is-hidden"); store.set("cl-nx-hidden", "1"); });
  }

  /* ---------- header ---------- */
  const hdr = $("#hdr");
  const onScroll = () => hdr?.classList.toggle("is-stuck", scrollY > 4);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  const burger = $(".burger"), mnav = $("#mnav");
  function setMenu(open) {
    if (!burger || !mnav) return;
    if (open) root.style.setProperty("--mnav-top", Math.max(0, hdr.getBoundingClientRect().bottom) + "px");
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    mnav.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);
    if (open) $("a", mnav)?.focus({ preventScroll: true });
  }
  burger?.addEventListener("click", () => setMenu(burger.getAttribute("aria-expanded") !== "true"));
  mnav?.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  addEventListener("resize", () => { if (innerWidth > 1080) setMenu(false); });

  // Films mega menu: opens on hover, or ArrowDown / Space from the keyboard. The link itself still navigates.
  const megaBtn = $("[data-mega-btn]"), mega = $("#mega");
  if (megaBtn && mega) {
    const li = megaBtn.parentElement; let t;
    const set = (v) => { clearTimeout(t); megaBtn.setAttribute("aria-expanded", String(v)); mega.classList.toggle("is-open", v); };
    li.addEventListener("mouseenter", () => { if (matchMedia("(hover: hover)").matches) set(true); });
    li.addEventListener("mouseleave", () => { t = setTimeout(() => set(false), 140); });
    megaBtn.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === " ") { e.preventDefault(); set(true); $("a", mega)?.focus(); }
    });
    mega.addEventListener("keydown", (e) => {
      const items = $$("a", mega), i = items.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    });
    li.addEventListener("focusout", (e) => { if (!li.contains(e.relatedTarget)) set(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && mega.classList.contains("is-open")) { set(false); megaBtn.focus(); } });
  }
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && mnav?.classList.contains("is-open")) { setMenu(false); burger.focus(); } });

  /* ---------- tabs ---------- */
  $$("[data-tabs]").forEach((box) => {
    const tabs = $$('[role="tab"]', box);
    const select = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1;
        const p = document.getElementById(t.getAttribute("aria-controls")); if (p) p.hidden = !on;
      });
      if (focus) tab.focus({ preventScroll: true });
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(t));
      t.addEventListener("keydown", (e) => {
        const map = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 };
        if (e.key in map) { e.preventDefault(); select(tabs[(map[e.key] + tabs.length) % tabs.length], true); }
      });
    });
  });

  /* ---------- custom select (wraps a native <select>, which stays the source of truth) ---------- */
  let selN = 0;
  $$(".sel select").forEach((sel) => {
    const wrap = sel.parentElement, id = "sel-" + ++selN;
    sel.tabIndex = -1; sel.setAttribute("aria-hidden", "true");
    const label = document.querySelector(`label[for="${sel.id}"]`);
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "sel-btn"; btn.id = sel.id + "-btn";
    btn.setAttribute("aria-haspopup", "listbox"); btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-controls", id);
    btn.innerHTML = `<span></span><svg aria-hidden="true"><use href="#i-down"/></svg>`;
    if (label) { label.htmlFor = btn.id; btn.setAttribute("aria-labelledby", `${label.id || (label.id = sel.id + "-l")} ${btn.id}`); }
    const list = document.createElement("ul");
    list.className = "sel-list"; list.id = id; list.setAttribute("role", "listbox"); list.tabIndex = -1; list.hidden = true;
    if (label) list.setAttribute("aria-labelledby", label.id);
    [...sel.options].forEach((o, i) => {
      const li = document.createElement("li");
      li.setAttribute("role", "option"); li.id = `${id}-${i}`; li.dataset.i = i; li.textContent = o.textContent;
      list.appendChild(li);
    });
    wrap.append(btn, list);
    let active = 0;
    const render = () => {
      const o = sel.options[sel.selectedIndex];
      $("span", btn).textContent = o ? o.textContent : "";
      btn.toggleAttribute("data-empty", !sel.value);
      $$("li", list).forEach((li, i) => li.setAttribute("aria-selected", String(i === sel.selectedIndex)));
    };
    const setActive = (i) => {
      active = Math.max(0, Math.min(sel.options.length - 1, i));
      $$("li", list).forEach((li, j) => li.classList.toggle("is-active", j === active));
      list.setAttribute("aria-activedescendant", `${id}-${active}`);
      list.children[active]?.scrollIntoView({ block: "nearest" });
    };
    const open = (v) => {
      list.hidden = !v; btn.setAttribute("aria-expanded", String(v));
      if (v) { setActive(sel.selectedIndex); list.focus({ preventScroll: true }); }
    };
    const choose = (i) => {
      sel.selectedIndex = i; sel.dispatchEvent(new Event("change", { bubbles: true }));
      render(); open(false); btn.focus({ preventScroll: true });
      wrap.closest(".field")?.classList.remove("is-invalid");
    };
    btn.addEventListener("click", () => open(list.hidden));
    btn.addEventListener("keydown", (e) => { if (["ArrowDown", "ArrowUp"].includes(e.key)) { e.preventDefault(); open(true); } });
    list.addEventListener("click", (e) => { const li = e.target.closest("li"); if (li) choose(+li.dataset.i); });
    list.addEventListener("mousemove", (e) => { const li = e.target.closest("li"); if (li) setActive(+li.dataset.i); });
    list.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
      else if (e.key === "Home") { e.preventDefault(); setActive(0); }
      else if (e.key === "End") { e.preventDefault(); setActive(sel.options.length - 1); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(active); }
      else if (e.key === "Escape" || e.key === "Tab") { open(false); if (e.key === "Escape") { e.stopPropagation(); btn.focus(); } }
    });
    document.addEventListener("click", (e) => { if (!wrap.contains(e.target)) open(false); });
    sel.addEventListener("change", render);
    sel._render = render;
    render();
  });

  /* ---------- videos: load near the viewport, play while visible ---------- */
  const vids = $$("video[data-src]");
  const playSafe = (v) => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };
  const btnFor = (v) => v.parentElement.querySelector(".pp");
  vids.forEach((v) => {
    const b = btnFor(v);
    if (reduce && b) { b.setAttribute("aria-pressed", "false"); b.setAttribute("aria-label", "Play video"); v.dataset.paused = "1"; }
    b?.addEventListener("click", () => {
      if (!v.src) v.src = v.dataset.src;
      const playing = b.getAttribute("aria-pressed") === "true";
      if (playing) { v.pause(); v.dataset.paused = "1"; } else { delete v.dataset.paused; playSafe(v); }
      b.setAttribute("aria-pressed", String(!playing)); b.setAttribute("aria-label", playing ? "Play video" : "Pause video");
    });
  });
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => entries.forEach(({ target: v, isIntersecting }) => {
      if (isIntersecting) { if (!v.src) v.src = v.dataset.src; if (!v.dataset.paused) playSafe(v); }
      else if (!v.paused) v.pause();
    }), { rootMargin: "120px 0px", threshold: 0.35 });
    vids.forEach((v) => io.observe(v));
  }

  /* ---------- products page: highlight the section in view ---------- */
  const spy = $("[data-spy]");
  if (spy && "IntersectionObserver" in window) {
    const links = $$("a", spy), map = new Map(links.map((a) => [a.hash.slice(1), a]));
    const so = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.classList.remove("is-on"));
      const a = map.get(e.target.id); if (a) { a.classList.add("is-on"); a.scrollIntoView({ block: "nearest", inline: "nearest" }); }
    }), { rootMargin: "-35% 0px -60% 0px" });
    map.forEach((_, id) => { const s = document.getElementById(id); if (s) so.observe(s); });
  }

  /* ---------- copy email ---------- */
  $$("[data-copy]").forEach((b) => b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = "Copied"; setTimeout(() => (b.textContent = "Copy"), 1600); }
    catch { location.href = "mailto:" + b.dataset.copy; }
  }));

  /* ---------- quote form ---------- */
  $$("form[data-form]").forEach((f) => {
    const q = new URLSearchParams(location.search);
    const setSel = (name, v) => { const s = $(`select[name="${name}"]`, f); if (s && v && [...s.options].some((o) => o.value === v)) { s.value = v; s._render?.(); } };
    setSel("request", q.get("topic")); setSel("business", q.get("type"));
    if (q.get("email")) $("#f-email", f).value = q.get("email");
    if (q.get("film")) { const c = $(`[data-film="${q.get("film")}"]`, f); if (c) c.checked = true; }

    const fieldOf = (el) => el.closest(".field") || el.closest(".consent");
    f.addEventListener("submit", async (e) => {
      e.preventDefault(); let ok = true;
      $$("[required]", f).forEach((i) => {
        let valid = i.type === "checkbox" ? i.checked : i.value.trim() !== "";
        if (valid && i.type === "email") valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(i.value.trim());
        fieldOf(i)?.classList.toggle("is-invalid", !valid); if (!valid) ok = false;
      });
      if (!ok) { const bad = $(".is-invalid", f); (bad.querySelector(".sel-btn") || bad.querySelector("input, textarea"))?.focus(); return; }
      const fd = new FormData(f), data = {};
      for (const [k, v] of fd.entries()) { if (k === "consent") continue; const label = k === "request" || k === "business" || k === "incoterm" ? $(`select[name="${k}"]`, f).selectedOptions[0]?.textContent : v; data[k] = data[k] ? data[k] + ", " + label : label; }
      const btn = $("[type=submit]", f); btn.setAttribute("aria-busy", "true"); btn.disabled = true;
      const err = $(".form-err", f); err.hidden = true;
      try {
        if (CONFIG.formEndpoint) {
          const r = await fetch(CONFIG.formEndpoint, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify(data) });
          if (!r.ok) throw new Error("server returned " + r.status);
          const t = $("[data-ok-text]"); if (t) t.textContent = "Thank you. Your request is with export sales, and Kitty will reply by email, usually within one working day (China time).";
        } else {
          const body = Object.entries(data).filter(([, v]) => v).map(([k, v]) => `${k[0].toUpperCase() + k.slice(1)}: ${v}`).join("\n");
          location.href = mail(`${data.request || "Quote request"} from ${data.company || data.name}`, body);
        }
        f.classList.add("is-sent"); f.nextElementSibling?.focus();
      } catch (x) {
        err.hidden = false; err.textContent = `The request didn't send (${x.message}). Email ${CONFIG.email} and we'll reply the same way.`;
      } finally { btn.removeAttribute("aria-busy"); btn.disabled = false; }
    });
    $$("input, textarea", f).forEach((i) => i.addEventListener(i.type === "checkbox" ? "change" : "input", () => fieldOf(i)?.classList.remove("is-invalid")));
  });

  /* ---------- assistant ---------- */
  const bot = $("#bot"), fab = $("[data-bot-fab]"), log = $("#bot-log"), quick = $("#bot-quick"), bform = $("#bot-form"), input = $("#bot-in");
  const KB = [
    { k: ["moq", "minimum", "min order", "how many rolls", "one roll", "1 roll"], a: "Stock colour PPF ships from a single roll. Production runs start at 5–10 rolls for PPF and 10–20 rolls for wrap film and window tint. Custom colours depend on the specification." },
    { k: ["lead", "production time", "how long", "days", "delivery time"], a: "Production: wrap film 3–7 days, PPF 5–12 days, window tint 5–10 days. Custom and private label orders can take longer. Transit time depends on the route you choose." },
    { k: ["warranty", "guarantee", "yellow"], a: "PPF 5–10 years depending on the line (top clear TPU 10 years, non-yellowing), window tint 3–7 years, wrap film 1–3 years. Defective or damaged rolls are replaced or refunded." },
    { k: ["ship", "ddp", "freight", "sea", "air", "dhl", "fedex", "ups", "rail", "container", "fob", "cif", "exw", "incoterm"], a: "We ship by sea (FCL or LCL), air, express (DHL, UPS, FedEx) and rail. DDP, duties paid to your door, is available to the USA, Europe, the Middle East and Southeast Asia." },
    { k: ["sample", "swatch", "book", "catalog", "catalogue"], a: `Sample kits are free for distributors, and the swatch set comes as Book A and Book B in one box. <a href="contact.html?topic=swatch">Order samples here</a>.` },
    { k: ["oem", "odm", "private label", "logo", "brand", "white label", "packaging"], a: `Yes. We print your logo on the liner or core, make your boxes and labels, match colours, set custom widths and VLT, and supply test reports. <a href="oem-odm.html">How private label works</a>.` },
    { k: ["distributor", "dealer", "agent", "exclusive", "wholesale", "partner"], a: `Distributors get the catalogue and trade prices, free sample kits, dealer training, marketing support and install guidance. <a href="distributors.html">How distribution works</a>.` },
    { k: ["colour", "color", "red", "blue", "purple", "grey", "gray", "chameleon", "gold", "green", "orange", "yellow", "tiffany", "nardo"], a: `Stock colour PPF: Ferrari Red, Midnight Purple, Nardo Grey, Sapphire Blue, Chameleon, Emerald Green, Champagne Gold, McLaren Orange, Sunflower Yellow and Tiffany Blue, with more in the swatch set. <a href="products.html#colour-ppf">See the colours</a>.` },
    { k: ["thick", "mil", "micron", "tpu", "material", "lubrizol"], a: "Clear PPF comes in 6, 7.5, 8 and 10 mil on an aliphatic TPU base made with premium U.S. materials, with a self-healing, hydrophobic top coat. Colour PPF rolls are 1.52 × 15 m." },
    { k: ["price", "cost", "quote", "how much", "pricing"], a: `Prices depend on the film, quantity and destination, so export sales quotes each order. <a href="contact.html?topic=catalogue">Request the price list</a> and Kitty will reply by email.` },
    { k: ["certif", "iso", "sgs", "reach", "rohs", "msds", "document"], a: "We work under an ISO quality system with SGS testing. Shipments come with invoice, packing list, B/L, certificate of origin, MSDS, RoHS, REACH, ISO certificates and test reports." },
    { k: ["tint", "window", "ceramic", "vlt", "heat", "architect", "building", "glass"], a: `Window tint: dyed, carbon, ceramic and nano-ceramic IR, 5–70% VLT, 3–7 year warranties. Architectural film: solar control, privacy, frosted and mirror (silver, gold, green, blue). <a href="products.html#tint">Specifications</a>.` },
    { k: ["contact", "email", "phone", "whatsapp", "call", "talk", "human", "kitty", "sales"], a: `Email <a href="${mail("Enquiry from website")}">${CONFIG.email}</a> or call <a href="tel:+8613925829220">${CONFIG.phone}</a>. Or use the <a href="contact.html">quote form</a> and Kitty from export sales will reply.` },
    { k: ["where", "address", "factory", "located", "visit", "china", "qingyuan"], a: `Building 28, Hongrun Valley Science and Technology Park, Qingcheng District, Qingyuan, Guangdong, about an hour from Guangzhou. Visits by appointment. <a href="contact.html?topic=visit">Book a visit</a>.` },
    { k: ["install", "heat gun", "how to", "apply", "instructions", "store", "storage"], a: "Orders can include install videos, manuals, heat-gun temperature guidance and tool kits. Store rolls at 18–28 °C, away from sunlight and high heat." },
    { k: ["hello", "hi", "hey", "salam", "assalam"], a: "Hello. Ask me about MOQ, lead times, colours, warranty, shipping or private label." },
  ];
  const QUICK = ["What's the MOQ?", "Lead times", "Warranty", "Shipping and DDP", "Private label", "Get prices"];
  const add = (html, who = "b") => { const m = document.createElement("div"); m.className = `msg ${who}`; m.innerHTML = html; log.appendChild(m); log.scrollTop = log.scrollHeight; return m; };
  const answer = (q) => {
    const s = q.toLowerCase(); let best = null, score = 0;
    KB.forEach((e) => { const n = e.k.reduce((a, k) => a + (s.includes(k) ? k.length : 0), 0); if (n > score) { score = n; best = e; } });
    return best ? best.a : `I don't have an exact answer for that. Export sales can help: <a href="${mail("Question: " + q.slice(0, 60))}">email the team</a> or use the <a href="contact.html">quote form</a>.`;
  };
  const ask = (q) => {
    if (!q.trim()) return; add(q.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c]), "u"); input.value = "";
    const t = add("<i></i><i></i><i></i>"); t.classList.add("typing");
    setTimeout(() => { t.remove(); add(answer(q)); }, reduce ? 60 : 520);
  };
  let started = false;
  const openBot = (v) => {
    bot.classList.toggle("is-open", v); fab.setAttribute("aria-expanded", String(v));
    if (v && !started) {
      started = true; add("Hi, I'm the Carlise assistant. Ask about MOQ, colours, lead times, warranty, shipping or private label.");
      QUICK.forEach((q) => { const b = document.createElement("button"); b.type = "button"; b.textContent = q; b.onclick = () => ask(q); quick.appendChild(b); });
    }
    if (v) setTimeout(() => input.focus({ preventScroll: true }), 60);
  };
  if (bot && fab) {
    fab.addEventListener("click", () => openBot(!bot.classList.contains("is-open")));
    $("[data-bot-close]", bot)?.addEventListener("click", () => { openBot(false); fab.focus(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && bot.classList.contains("is-open")) { openBot(false); fab.focus(); } });
    bform.addEventListener("submit", (e) => { e.preventDefault(); ask(input.value); });
  }

  /* ---------- cookie consent ---------- */
  const ck = $("#cookie");
  const loadAnalytics = () => {
    if (!CONFIG.gaId || window.__ga) return; window.__ga = 1;
    const s = document.createElement("script"); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${CONFIG.gaId}`; document.head.appendChild(s);
    window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); }; gtag("js", new Date()); gtag("config", CONFIG.gaId, { anonymize_ip: true });
  };
  const save = (c) => { store.set("cl-consent", JSON.stringify({ ...c, t: Date.now() })); ck.classList.remove("is-open", "show-prefs"); if (c.analytics) loadAnalytics(); };
  if (ck) {
    let saved = null; try { saved = JSON.parse(store.get("cl-consent")); } catch {}
    if (saved?.analytics) loadAnalytics();
    if (!saved) setTimeout(() => ck.classList.add("is-open"), 1400);
    $$("[data-ck]", ck).forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.ck;
      if (k === "all") save({ analytics: true });
      else if (k === "essential") save({ analytics: false });
      else if (ck.classList.contains("show-prefs")) save({ analytics: $("#ck-analytics").checked });
      else { ck.classList.add("show-prefs"); b.textContent = "Save choices"; }
    }));
    $$("[data-cookie-open]").forEach((a) => a.addEventListener("click", (e) => {
      e.preventDefault(); $("#ck-analytics").checked = !!saved?.analytics || !!JSON.parse(store.get("cl-consent") || "{}").analytics;
      ck.classList.add("is-open", "show-prefs"); const s = $('[data-ck="prefs"]', ck); if (s) s.textContent = "Save choices";
    }));
  }
})();

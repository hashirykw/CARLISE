/* Carlise site behaviour. Built by Nexlyr Solutions. */
import { LINES, SITE, DESK, SEARCH } from "./data.mjs";
import { ic } from "./icons.mjs";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const phone = matchMedia("(max-width:900px), (pointer:coarse)").matches; if (phone) root.classList.add("ph");
const tilt = { c: null };
const emit = (n, detail) => dispatchEvent(new CustomEvent("carlise:" + n, { detail }));
const CONFIG = { gaId: "" }; // Google Analytics ID, e.g. "G-XXXX". Loads only after consent.

$$("[data-year]").forEach((n) => (n.textContent = new Date().getFullYear()));
$$("[data-today]").forEach((n) => (n.textContent = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })));

/* theme: the tunnel lights switch on */
const tbs = $$("[data-theme-toggle]"), sts = $$("[data-set-theme]"), sync = () => { sts.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.setTheme === root.dataset.theme))); tbs.forEach((b) => b.setAttribute("aria-checked", String(root.dataset.theme !== "dark"))); }; sync();
const setTheme = (t) => { root.dataset.theme = t; store.set("cl-theme", t); };
let seen = root.dataset.theme || "light"; const themed = () => { const t = root.dataset.theme || "light"; if (t !== seen) { seen = t; sync(); emit("theme", t); } }; new MutationObserver(themed).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
[...tbs, ...sts].forEach((b) => b.addEventListener("click", () => { const t = b.dataset.setTheme || (root.dataset.theme === "dark" ? "light" : "dark"); if (t === root.dataset.theme) return; if (!document.startViewTransition || reduce) return setTheme(t);
  const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; root.style.setProperty("--tx", x + "px"); root.style.setProperty("--ty", y + "px"); root.style.setProperty("--tr", Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 1.25 + "px"); root.classList.add("vt"); document.startViewTransition(() => setTheme(t)).finished.finally(() => root.classList.remove("vt")); }));

/* menu */
const bg = $(".burger"), mn = $("#mnav");
const menu = (o) => { bg.setAttribute("aria-expanded", o); bg.setAttribute("aria-label", o ? "Close menu" : "Open menu"); mn.classList.toggle("on", o); document.body.style.overflow = o ? "hidden" : ""; };
bg?.addEventListener("click", () => menu(bg.getAttribute("aria-expanded") !== "true")); mn?.addEventListener("click", (e) => e.target.closest("a") && menu(false)); addEventListener("keydown", (e) => e.key === "Escape" && mn?.classList.contains("on") && (menu(false), bg.focus()));

/* header: dropdowns, progress line, compact state */
const hd = $("[data-hd]"), dms = $$(".dm"), pgl = $("[data-pg]"); let dt;
const dmo = (d) => dms.forEach((x) => { const o = x === d; x.classList.toggle("on", o); $("button", x).setAttribute("aria-expanded", o); });
dms.forEach((d) => { const b = $("button", d); let by = 0; b.addEventListener("click", () => { if (performance.now() - by < 350) return; dmo(d.classList.contains("on") ? null : d); });
  if (matchMedia("(hover:hover) and (pointer:fine)").matches) { d.addEventListener("pointerenter", () => { clearTimeout(dt); by = performance.now(); dmo(d); }); d.addEventListener("pointerleave", () => { dt = setTimeout(() => dmo(null), 180); }); }
  d.addEventListener("keydown", (e) => { const l = $$(".mg a", d), i = l.indexOf(document.activeElement); if (e.key === "Escape") { dmo(null); b.focus(); } if (e.key === "ArrowDown") { e.preventDefault(); dmo(d); l[Math.min(l.length - 1, i + 1)].focus(); } if (e.key === "ArrowUp" && i >= 0) { e.preventDefault(); (l[i - 1] || b).focus(); } });
  d.addEventListener("focusout", (e) => { if (e.relatedTarget && !d.contains(e.relatedTarget)) dmo(null); }); d.addEventListener("click", (e) => e.target.closest(".mg a") && dmo(null)); });
document.addEventListener("pointerdown", (e) => !e.target.closest(".dm") && dmo(null));

/* site search */
{ const dg = document.createElement("dialog"); dg.className = "fd"; dg.setAttribute("aria-label", "Search"); dg.innerHTML = `<div class="fdb glass"><div class="fdi">${ic("search")}<input type="text" aria-label="Search films, colours and questions" placeholder="Search films, colours, terms" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="fdl"><button type="button" class="fdx" aria-label="Close search">Esc</button></div><ul id="fdl" role="listbox"></ul></div>`; document.body.append(dg);
  const q = $("input", dg), ul = $("ul", dg); let at = 0; const mk = () => $$("a", ul).forEach((a, i) => { a.classList.toggle("at", i === at); a.setAttribute("aria-selected", i === at); if (i === at) a.scrollIntoView({ block: "nearest" }); });
  const run = () => { const w = q.value.toLowerCase().replace("color", "colour").split(/\s+/).filter(Boolean), r = (w.length ? SEARCH.map((s) => [s, w.reduce((n, x) => { const t = s[0].toLowerCase(), k = (s[1] + " " + s[3]).toLowerCase(); return n < 0 ? n : t.startsWith(x) ? n + 4 : t.includes(x) ? n + 3 : k.includes(x) ? n + 1 : -1; }, 0)]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).map((x) => x[0]) : SEARCH.filter((s) => s[1] === "Product" || s[1] === "Support")).slice(0, 8); at = 0; ul.innerHTML = r.length ? r.map((s) => `<li role="presentation"><a role="option" href="${s[2]}"><b>${s[0]}</b><small>${s[1]}</small></a></li>`).join("") : `<li class="no">Nothing found. Try a film name, or ask on <a href="https://wa.me/${SITE.wa}">WhatsApp</a>.</li>`; mk(); };
  const open = () => { menu(false); dmo(null); q.value = ""; run(); dg.showModal(); q.focus(); }; $$("[data-find]").forEach((b) => b.addEventListener("click", open)); addEventListener("keydown", (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (!dg.open) open(); } });
  q.addEventListener("input", run); dg.addEventListener("keydown", (e) => { const l = $$("a[role]", ul); if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); at = (at + (e.key === "ArrowDown" ? 1 : -1) + l.length) % l.length; mk(); } else if (e.key === "Enter" && document.activeElement === q) { e.preventDefault(); l[at]?.click(); } }); dg.addEventListener("click", (e) => { if (e.target === dg || e.target.closest(".fdx") || e.target.closest("a")) dg.close(); }); }

/* counters: every wheel follows the running number, so the figure really counts up */
const ease = (t) => 1 - Math.pow(1 - t, 4), count = (ms, f) => { const t0 = performance.now(); const go = (t) => { const p = Math.min(1, Math.max(0, (t - t0) / ms)); f(ease(p), p === 1); if (p < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); };
$$("[data-od]").forEach((o, k) => { const v = +o.dataset.od, n = String(v).length; if (reduce) return;
  o.innerHTML = `<span class="vh">${v}+</span>` + Array.from({ length: n }, () => `<span class="od" aria-hidden="true"><span>${"01234567890".split("").map((x) => `<i>${x}</i>`).join("")}</span></span>`).join("") + '<span class="pl" aria-hidden="true">+</span>';
  const w = $$(".od>span", o), put = (x) => w.forEach((c, i) => { const p = 10 ** (n - 1 - i), q = x / p, lo = Math.floor(q), fr = p === 1 ? q - lo : Math.max(0, (x % p) / p * 10 - 9); c.style.transform = `translateY(${-((lo % 10) + fr) * 100 / 11}%)`; c.parentNode.style.opacity = x < p && i < n - 1 ? 0.22 : 1; }); put(0);
  const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); setTimeout(() => count(2600, (p, end) => { put(end ? v : v * p); if (end) o.classList.add("dn"); }), k * 140); }, { threshold: 0.6 }); io.observe(o); });
if (!reduce) $$("[data-ct]").forEach((c) => { const v = +c.dataset.ct; c.style.minWidth = c.offsetWidth + "px"; count(1900, (p) => { c.textContent = Math.round(v * p); }); });
{ const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add("vw"); } }), { rootMargin: "0px 0px -12% 0px" }); $$(".fts,.cut,.pst,.chk").forEach((x) => io.observe(x)); }

/* blocks ease in once as they arrive */
if (!reduce) { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add("in2"); } }), { rootMargin: "0px 0px -10% 0px" }); $$(".top .lead,.rg .tabs,.by,.tb,.tools,.gl>div:first-child,.lbf,.sheet,.fq>div:last-child,.steps,.three,.duo>*,.fs>*,.cols>*,.fx>*,.vis,.ap>div").forEach((x) => { if (x.getBoundingClientRect().top > innerHeight) { x.classList.add("rv"); io.observe(x); } }); }

/* light follows the pointer across cards */
if (matchMedia("(hover:hover)").matches) document.addEventListener("pointermove", (e) => { const c = e.target.closest?.("[data-spot],.tool,.lbf,.mg a,.wd"); if (!c) return; const r = c.getBoundingClientRect(); c.style.setProperty("--mx", e.clientX - r.left + "px"); c.style.setProperty("--my", e.clientY - r.top + "px"); }, { passive: true });

/* cards lean toward the pointer, icons float above them */
if (!phone && !reduce) document.addEventListener("pointermove", (e) => { const c = e.target.closest?.(".fts li,.pst a,.chk li,.mp li a,.dgr button"); if (c !== tilt.c) { tilt.c?.style.removeProperty("--rx"); tilt.c?.style.removeProperty("--ry"); tilt.c = c; } if (!c) return; const r = c.getBoundingClientRect(); c.style.setProperty("--ry", (((e.clientX - r.left) / r.width - 0.5) * 11).toFixed(2) + "deg"); c.style.setProperty("--rx", ((0.5 - (e.clientY - r.top) / r.height) * 9).toFixed(2) + "deg"); }, { passive: true });

/* case filter */
$("[data-flt]")?.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; $$("[data-flt] button").forEach((x) => x.setAttribute("aria-pressed", x === b)); $$(".cars button").forEach((c) => { const d = c.dataset.d, k = /wrap/i.test(d) ? "wrap" : /tint/i.test(d) ? "tint" : "colour"; c.hidden = !!b.dataset.f && b.dataset.f !== k; }); });

/* cookies */
const ck = $("[data-ck]"); let consent = store.get("cl-consent");
const ga = () => { if (consent !== "all" || !CONFIG.gaId || window.gtag) return; const s = document.createElement("script"); s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + CONFIG.gaId; document.head.append(s); window.dataLayer = []; window.gtag = function () { dataLayer.push(arguments); }; gtag("js", new Date()); gtag("config", CONFIG.gaId); };
if (!consent) setTimeout(() => ck.classList.add("on"), 2600); ga();
ck.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const set = $("[data-ck-set]", ck);
  if ("ckMore" in b.dataset) { if (set.hidden) { set.hidden = false; b.textContent = "Save choice"; return; } consent = $("#ck-an").checked ? "all" : "none"; } else consent = b.dataset.ckV;
  store.set("cl-consent", consent); ck.classList.remove("on"); ga(); });
$("[data-ck-open]")?.addEventListener("click", () => ck.classList.add("on"));

/* headings are squeegeed on, once */
if (!reduce && !phone && CSS.registerProperty) { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.remove("prew"); e.target.classList.add("wipe"); e.target.addEventListener("animationend", () => e.target.classList.remove("wipe"), { once: true }); } }), { rootMargin: "0px 0px -8% 0px" }); $$("[data-wipe]").forEach((h) => { if (h.getBoundingClientRect().top > innerHeight) { h.classList.add("prew"); io.observe(h); } }); }

/* 3D scenes load when they come near */
/* devices that would draw WebGL on the CPU get the rendered stills instead of a slideshow */
const gl = (() => { try { const c = document.createElement("canvas").getContext("webgl2"); if (!c) return false; const x = c.getExtension("WEBGL_debug_renderer_info"), n = x ? c.getParameter(x.UNMASKED_RENDERER_WEBGL) : ""; c.getExtension("WEBGL_lose_context")?.loseContext(); return window.__gl || !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(n); } catch { return false; } })(), live = {};
if (!gl) root.classList.add("no3d");
const start = (el) => { const n = el.dataset.scene; if (live[n]) return live[n]; return (live[n] = import(new URL(`js/3d/${n}.js`, document.baseURI).href).then((m) => m.default(el)).catch((e) => { console.warn("3D unavailable:", n, e.message); })); };
if (gl) {
  let mt; const near = new Set(), rest = () => { window.__moving = false; const el = [...near].find((x) => { const r = x.getBoundingClientRect(); return x.dataset.scene === "bay" ? r.top < innerHeight * 2.5 && r.bottom > 0 : r.top < innerHeight * 0.85 && r.bottom > innerHeight * 0.15; }); if (el) { near.delete(el); start(el); } };
  if (phone) { const mv = () => { window.__moving = true; clearTimeout(mt); mt = setTimeout(rest, 260); }; addEventListener("scroll", mv, { passive: true }); }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; io.unobserve(e.target); if (phone) { near.add(e.target); if (!window.__moving) { clearTimeout(mt); mt = setTimeout(rest, 260); } } else start(e.target); }), { rootMargin: phone ? "120% 0px" : "900px 0px" });
  $$("[data-scene]").forEach((el) => { if ("eager" in el.dataset) { const go = () => (window.requestIdleCallback || setTimeout)(() => start(el), { timeout: 900 }); document.readyState === "complete" ? go() : addEventListener("load", go); } else io.observe(el); });
}

/* smooth wheel scrolling on desktop */
let lenis; if (!reduce && matchMedia("(pointer:fine)").matches) import(new URL("js/lenis.js", document.baseURI).href).then(({ default: L }) => { lenis = new L({ lerp: 0.11, wheelMultiplier: 1 }); const f = (t) => { lenis.raf(t); requestAnimationFrame(f); }; requestAnimationFrame(f); }).catch(() => {});
document.addEventListener("click", (e) => { const a = e.target.closest('a[href^="#"]'); if (!a || a.hash.length < 2) return; const t = $(a.hash); if (!t) return; e.preventDefault(); lenis ? lenis.scrollTo(t, { offset: a.hash === "#quote" ? 0 : -76, duration: 1.4 }) : t.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); t.tabIndex = -1; t.focus({ preventScroll: true }); });

/* scroll: the walk through the hall, then the tour of the floor */
const cl = (v) => Math.min(1, Math.max(0, v)), hero = $("[data-hero]"), tourEl = $("[data-tour]");
const onScroll = []; let sq = 0;
onScroll.push(() => { pgl.style.transform = `scaleX(${scrollY / Math.max(1, root.scrollHeight - innerHeight)})`; if (!phone) hd.classList.toggle("sm", scrollY > 60); });
{ const wd = $$(".wd"); if (wd.length && phone) { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add("fl"); } }), { threshold: 0.45 }); wd.forEach((w) => io.observe(w)); }
  else if (wd.length) onScroll.push(() => { const H = innerHeight, t = wd.map((w) => w.getBoundingClientRect().top); if (t[0] > H * 1.2 || t[t.length - 1] < -H) return; wd.forEach((w, i) => { w.style.setProperty("--f", cl((H * 0.92 - t[i]) / (H * 0.6)).toFixed(3)); if (i + 1 < wd.length && !reduce) w.style.setProperty("--c", cl((H * 0.9 - t[i + 1]) / (H * 0.8)).toFixed(3)); }); }); }
const runScroll = () => { sq = 0; onScroll.forEach((f) => f()); };
if (hero && !reduce) { const hc = $("[data-hc]", hero), wk = $("[data-walk]", hero);
  onScroll.push(() => { const r = hero.getBoundingClientRect(), p = cl(-r.top / Math.max(1, r.height - innerHeight)); const a = cl(1 - (p - 0.12) / 0.26), b = cl((p - 0.46) / 0.2); hc.style.opacity = a; hc.style.visibility = a > 0.01 ? "" : "hidden"; hc.style.transform = `translateY(${(1 - a) * -26}px)`; wk.style.opacity = b; wk.style.visibility = b > 0.01 ? "visible" : ""; wk.style.transform = `translateY(${(1 - b) * 22}px)`; }); }
{ const d = $("[data-desk]"), box = $(".hero,.phx"); if (d && box) onScroll.push(() => d.classList.toggle("mini", box.getBoundingClientRect().bottom > innerHeight * 0.5)); }
if (tourEl) { const li = $$(".tl li", tourEl), tl = $(".tl", tourEl), N = li.length; let cur = 0; const pinned = () => getComputedStyle($(".tpin", tourEl)).position === "sticky";
  const set = (k) => { if (k === cur) return; li.forEach((l, i) => { l.classList.toggle("on", i === k); l.classList.toggle("pa", i < k); }); cur = k; };
  onScroll.push(() => { if (!pinned()) return; const r = tourEl.getBoundingClientRect(), p = cl(-r.top / Math.max(1, r.height - innerHeight)); tl.style.setProperty("--p", p.toFixed(4)); set(Math.min(N - 1, Math.floor(p * N))); });
  tl.addEventListener("click", (e) => { const b = e.target.closest("[data-step]"); if (!b || !pinned()) return; const r = tourEl.getBoundingClientRect(), y = scrollY + r.top + ((+b.dataset.step + 0.5) / N) * (r.height - innerHeight); lenis ? lenis.scrollTo(y, { duration: 1.1 }) : scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" }); }); }
if (onScroll.length) { addEventListener("scroll", () => (sq ||= requestAnimationFrame(runScroll)), { passive: true }); addEventListener("resize", runScroll); runScroll(); }

const press = (list, b) => list.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));

/* see your car wrapped: scroll, scene buttons, film and colour */
const by3 = $("[data-bay]"); if (by3) { const cs = $$("[data-bs]", by3), tb = $$("[data-bp]", by3), fb = $$("[data-bfilm]", by3), kb = $$("[data-bkind]", by3), add = $("[data-add]", by3), tk = $$(".btk i", by3); let cur = 0, kind = "wrap", pick = fb.find((b) => b.dataset.bfilm === "nardo-grey"); const pinned = () => gl && !reduce && getComputedStyle($(".bpin", by3)).position === "sticky";
  const show = (i) => { if (i === cur) return; cur = i; cs.forEach((c, k) => c.classList.toggle("on", k === i)); press(tb, tb[i]); by3.dataset.s = i; }; by3.dataset.s = 0; new IntersectionObserver(([e]) => root.classList.toggle("inbay", e.isIntersecting), { rootMargin: "-55% 0px -40% 0px" }).observe(by3);
  tb.forEach((b, i) => b.addEventListener("click", () => { if (pinned()) { const y = scrollY + by3.getBoundingClientRect().top + b.dataset.bp * (by3.offsetHeight - innerHeight); lenis ? lenis.scrollTo(y, { duration: 1.8 }) : scrollTo({ top: y, behavior: "smooth" }); } else { show(i); emit("bay", { p: +b.dataset.bp }); } }));
  { const g = $("[data-bdg]", by3), st = $(".stage", by3); let n = 0; if (!phone) st.addEventListener("pointermove", (e) => { const r = st.getBoundingClientRect(); g.style.transform = `translate(${e.clientX - r.left + 18}px, ${e.clientY - r.top + 20}px)`; g.classList.toggle("on", n < 2 && !e.target.closest("button")); }, { passive: true }); st.addEventListener("pointerleave", () => g.classList.remove("on")); st.addEventListener("pointerup", () => { if (++n >= (phone ? 1 : 2)) { g.classList.remove("on"); by3.classList.add("tried"); } }); st.addEventListener("dragstart", (e) => e.preventDefault()); }
  $("[data-bspin]", by3).addEventListener("click", () => emit("bay", { spin: 1 })); $("[data-btop]", by3).addEventListener("click", (e) => { const b = e.currentTarget, o = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", o); emit("bay", { top: o }); });
  /* fetch the model quietly once the page has settled, so the car is ready on arrival */
  if (gl && !navigator.connection?.saveData) addEventListener("load", () => setTimeout(() => [innerWidth < 760 ? "models/car-m.glb" : "models/car.glb", "v1/js/draco/draco_decoder.wasm", "v1/js/draco/draco_wasm_wrapper.js", "js/3d/bay.js"].forEach((h) => { const l = document.createElement("link"); l.rel = "prefetch"; l.href = h; document.head.append(l); }), 700));
  const label = () => { const n = pick.dataset.n; $("[data-bn]", by3).textContent = kind === "ppf" ? "Clear PPF" : n; $("[data-bf]", by3).textContent = kind === "ppf" ? "Over white paint, gloss, 6–10 mil" : kind === "wrap" ? "Matte colour PPF, made to order" : pick.dataset.f + " TPU, 1.52 × 15 m"; add.dataset.add = kind === "ppf" ? "ppf" : "colour"; kind === "colour" ? (add.dataset.colour = n) : delete add.dataset.colour; by3.dataset.k = kind; emit("bay", { film: pick.dataset.bfilm, kind }); };
  fb.forEach((b) => b.addEventListener("click", () => { pick = b; press(fb, b); if (kind === "ppf") { kind = "colour"; press(kb, kb[1]); } label(); })); kb.forEach((b) => b.addEventListener("click", () => { kind = b.dataset.bkind; press(kb, b); label(); }));
  addEventListener("carlise:panel", ({ detail: d }) => { $("[data-pc]", by3).textContent = d.n; $("[data-pnm]", by3).textContent = d.n === d.of ? "Fully wrapped" : d.name; tk.forEach((t, i) => t.classList.toggle("on", i < d.n)); });
  onScroll.push(() => { if (!pinned()) return; const r = by3.getBoundingClientRect(); if (r.top > innerHeight || r.bottom < 0) return; const p = cl(-r.top / Math.max(1, r.height - innerHeight)); show(p < 0.66 ? 0 : p < 0.84 ? 1 : 2); }); }


/* film range */
$$("[data-range]").forEach((rg) => {
  const tabs = $$(".tab", rg), h = $(".hollow", rg);
  const pick = (id, focus) => { tabs.forEach((t) => { const on = t.dataset.line === id; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; $("#sp-" + t.dataset.line).hidden = !on; if (on) { if (focus) t.focus({ preventScroll: true }); if (innerWidth < 901) t.parentNode.scrollTo({ left: t.offsetLeft - 20, behavior: "smooth" }); h.classList.add("sw1"); setTimeout(() => { h.textContent = t.dataset.big; h.classList.remove("sw1"); }, 260); } }); emit("line", id); };
  tabs.forEach((t, i) => { t.addEventListener("click", () => pick(t.dataset.line)); t.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length].dataset.line, true); } }); });
  rg.addEventListener("pick", (e) => pick(e.detail));
});

/* self-healing panel */
const hs = $("[data-heal]"); if (hs) { const say = $("[data-heal-say]"), b = $("[data-heat]"); let done = false; b.addEventListener("click", () => (done ? emit("remark") : emit("heat"))); hs.addEventListener("heal", ({ detail: s }) => { done = s === "healed"; b.disabled = s === "heating"; say.textContent = { marked: "Marked. Now warm the film.", heating: "Warming the top coat…", healed: "Marks closed. Scratch it again." }[s]; b.textContent = done ? "Mark it again" : "Apply heat"; }); }

/* private label studio */
const lf = $("[data-label-form]"); let design = null; try { design = JSON.parse(store.get("cl-label")); } catch {}
if (lf) {
  const nm = $("#lb-name"), st = { name: "YOUR BRAND", box: "black", ink: "#e0112f", film: "sapphire-blue", logo: null, ...(design || {}) }; if (design?.name) nm.value = design.name;
  const push = () => { const { logo, ...s } = st; store.set("cl-label", JSON.stringify(s)); emit("label", { ...st }); };
  const mark = () => { [["box", "box"], ["ink", "ink"], ["roll", "film"]].forEach(([a, k]) => press($$(`[data-${a}]`, lf), $(`[data-${a}="${st[k]}"]`, lf))); }; mark();
  let tm; nm.addEventListener("input", () => { st.name = (nm.value.trim() || "YOUR BRAND").toUpperCase(); st.logo = null; clearTimeout(tm); tm = setTimeout(push, 90); });
  lf.addEventListener("click", (e) => { const b = e.target.closest("[data-box],[data-ink],[data-roll]"); if (!b) return; const d = b.dataset; if (d.box) { st.box = d.box; if (d.box === "white" && st.ink === "#ffffff") st.ink = "#e0112f"; if (d.box === "black" && st.ink === "#121315") st.ink = "#e0112f"; } if (d.ink) { st.ink = d.ink; if (st.box === "red" || st.box === "kraft") st.box = d.ink === "#121315" ? "white" : "black"; if (d.ink === "#121315" && st.box === "black") st.box = "white"; if (d.ink === "#ffffff") st.box = "black"; } if (d.roll) st.film = d.roll; mark(); push(); });
  $("#lb-logo").addEventListener("change", (e) => { const f = e.target.files[0]; if (!f) return; const i = new Image(); i.onload = () => { if (!i.width) { i.width = 800; i.height = 300; } st.logo = i; push(); }; const r = new FileReader(); r.onload = () => (i.src = r.result); r.readAsDataURL(f); });
  live.label ?? 0; const ls = $("[data-label]"); const wait = setInterval(() => { if (ls.classList.contains("is-live")) { clearInterval(wait); if (design || nm.value) push(); } }, 200);
  lf.addEventListener("submit", (e) => { e.preventDefault(); push(); design = { ...st, logo: undefined, hasLogo: !!st.logo }; const no = $("#q-no"); const t = `Private label: ${st.logo ? "own logo file" : st.name}, ${st.box} carton.`; if (no && !no.value.includes("Private label:")) { no.value = (no.value ? no.value + "\n" : "") + t; } else if (no) no.value = no.value.replace(/Private label:.*?carton\./, t); Q.note = no ? no.value : t; saveQ(); toast("Carton design added to your quote sheet."); });
}

/* quote sheet */
let Q = { n: {}, c: {}, note: "" }; try { Q = { ...Q, ...JSON.parse(store.get("cl-quote") || "{}") }; } catch {}
const saveQ = () => { store.set("cl-quote", JSON.stringify(Q)); const k = LINES.filter((l) => Q.n[l.id] > 0).length; $$("[data-count]").forEach((b) => { if (b.textContent !== String(k)) { b.textContent = k; b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); } }); draw(); };
const qf = $("[data-quote]"), T = $("[data-toast]"); let tt; const toast = (m) => { $("span", T).textContent = m; T.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => T.classList.remove("on"), 3600); };
const sheetText = () => { const v = (i) => $("#" + i)?.value.trim() || ""; const rows = LINES.filter((l) => Q.n[l.id] > 0).map((l) => `- ${l.name}: ${Q.n[l.id]} ${l.unit}${l.id === "colour" && Object.keys(Q.c).length ? ` (${Object.entries(Q.c).map(([a, b]) => `${a} × ${b}`).join(", ")})` : ""}`); return [`Hello Carlise, please quote:`, rows.length ? rows.join("\n") : "- Catalogue and trade price list", "", v("q-co") && `Company: ${v("q-co")}`, v("q-ct") && `Country: ${v("q-ct")}`, v("q-em") && `Email: ${v("q-em")}`, v("q-ty") && `We are: ${v("q-ty")}`, v("q-dt") && `Delivery: ${v("q-dt")}`, $("#q-kit")?.checked && "Please include a free sample kit.", v("q-no") && `Notes: ${v("q-no")}`].filter((x) => x !== false && x !== "").join("\n"); };
function draw() {
  if (!qf) return; let rolls = 0, lines = 0, days = -1, lead = "Add a film";
  LINES.forEach((l) => { const n = Q.n[l.id] || 0, r = $(`[data-row="${l.id}"]`, qf), i = $("input", r), s = $("[data-state]", r); if (document.activeElement !== i) i.value = n; if (n) { lines++; if (l.unit === "rolls") rolls += n; if (l.days > days) { days = l.days; lead = l.id === "arch" ? "Per project" : l.lead; } }
    s.className = !n || !l.min ? "" : n < l.min ? "lo" : "ok"; s.textContent = !n ? (l.min ? `Minimum ${l.moq}` : "Quoted per project") : l.min ? (n < l.min ? `Under the usual ${l.moq}. You can still ask.` : `Meets the minimum. ${l.lead === "Ships from stock" ? "Ships from stock" : "Made in " + l.lead}.`) : `${n} m², quoted per project.`; });
  $('[data-sum="rolls"]').textContent = rolls; $('[data-sum="lines"]').textContent = lines; $('[data-sum="lead"]').textContent = lead;
  const t = encodeURIComponent(sheetText()); $('[data-send="wa"]').href = `https://wa.me/${SITE.wa}?text=${t}`; $('[data-send="mail"]').href = `mailto:${SITE.email}?subject=${encodeURIComponent("Quote request")}&body=${t}`;
}
const setN = (id, n) => { Q.n[id] = Math.max(0, Math.min(9999, Math.round(n) || 0)); if (id === "colour" && !Q.n[id]) Q.c = {}; saveQ(); };
if (qf) {
  if (Q.note) $("#q-no").value = Q.note; const kit = $("#q-kit"); kit.checked = !!Q.kit; kit.addEventListener("change", () => { Q.kit = kit.checked; saveQ(); }); const kept = ["q-co", "q-ct", "q-em"]; try { const v = JSON.parse(sessionStorage.getItem("cl-who") || "{}"); kept.forEach((k) => v[k] && ($("#" + k).value = v[k])); qf.addEventListener("input", () => sessionStorage.setItem("cl-who", JSON.stringify(Object.fromEntries(kept.map((k) => [k, $("#" + k).value]))))); } catch {} const em = $("#q-em"), er = $("#q-err"), sy = $("[data-say]");
  $$("[data-row]", qf).forEach((r) => { const l = LINES.find((x) => x.id === r.dataset.row), i = $("input", r); r.addEventListener("click", (e) => { const d = e.target.dataset?.d; if (!d) return; const n = Q.n[l.id] || 0; setN(l.id, +d > 0 && !n && l.min > 1 ? l.min : +d < 0 && n === l.min && l.min > 1 ? 0 : n + d * l.step); }); i.addEventListener("input", () => setN(l.id, +i.value)); i.addEventListener("focus", () => i.select()); i.addEventListener("blur", draw); });
  qf.addEventListener("input", (e) => { if (e.target.id === "q-no") Q.note = e.target.value, store.set("cl-quote", JSON.stringify(Q)); if (e.target.id === "q-em" && !er.hidden && em.validity.valid) { er.hidden = true; em.removeAttribute("aria-invalid"); } draw(); }); qf.addEventListener("change", draw); qf.addEventListener("submit", (e) => e.preventDefault());
  $$("[data-send]", qf).forEach((b) => b.addEventListener("click", async (e) => { draw(); const bad = b.dataset.send !== "copy" && (!em.value ? "Add your email so export sales can reply." : !em.validity.valid ? "Enter an email like name@company.com." : ""); if (bad) { e.preventDefault(); er.textContent = bad; er.hidden = false; em.setAttribute("aria-invalid", "true"); em.focus(); return; }
    if (b.dataset.send === "copy") { try { await navigator.clipboard.writeText(sheetText()); sy.textContent = "Copied. Paste it into any chat or email."; } catch { sy.textContent = "Copying is blocked here. Use WhatsApp or email instead."; } } else sy.textContent = b.dataset.send === "wa" ? "WhatsApp is opening with your sheet. Press send there." : "Your email app is opening with your sheet. Press send there."; }));
}
document.addEventListener("click", (e) => { const b = e.target.closest("[data-add]"); if (!b) return; const l = LINES.find((x) => x.id === b.dataset.add), c = b.dataset.colour, n = Q.n[l.id] || 0; if (c) { Q.c[c] = (Q.c[c] || 0) + 1; setN(l.id, n + 1); } else setN(l.id, n ? n + l.step : l.min || l.step); toast(`${c || l.name}: ${Q.n[l.id]} ${l.unit}${c ? " of colour PPF" : ""} on your sheet.`.replace("1 rolls", "1 roll")); });
saveQ();

/* buyers: the photo follows the open row */
$$("[data-by]").forEach((by) => { const im = $$(".bp img", by); $$("details", by).forEach((d) => d.addEventListener("toggle", () => { if (!d.open) return; const k = +d.dataset.i; im.forEach((m, i) => { m.classList.toggle("pa", m.classList.contains("on") && i !== k); m.classList.toggle("on", i === k); }); })); });

/* photo viewer */
let zooms = $$("[data-zoom]"); if (zooms.length) { const all = zooms;
  const ic = (d) => `<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const lx = document.createElement("dialog"); lx.className = "lx"; lx.setAttribute("aria-label", "Photo viewer"); lx.innerHTML = `<div class="pic"><img alt=""></div><p class="cp"><b></b><span></span></p><button class="ic x" type="button" aria-label="Close">${ic("M4 4l10 10M14 4L4 14")}</button><button class="ic pv" type="button" aria-label="Previous photo">${ic("M11 3L5 9l6 6")}</button><button class="ic nx" type="button" aria-label="Next photo">${ic("M7 3l6 6-6 6")}</button>`; document.body.append(lx);
  let k = 0; const show = (i) => { k = (i + zooms.length) % zooms.length; const z = zooms[k], m = $("img", lx); m.src = z.dataset.zoom; m.alt = $("img", z).alt; $("b", lx).textContent = z.dataset.t; $(".cp span", lx).textContent = `${z.dataset.d}, ${k + 1} of ${zooms.length}`; };
  all.forEach((z) => z.addEventListener("click", () => { zooms = all.filter((x) => !x.hidden); show(zooms.indexOf(z)); lx.showModal(); lenis?.stop(); })); lx.addEventListener("close", () => { lenis?.start(); zooms[k].focus({ preventScroll: true }); });
  lx.addEventListener("click", (e) => { if (e.target.closest(".nx")) show(k + 1); else if (e.target.closest(".pv")) show(k - 1); else if (e.target.closest(".x") || !e.target.closest("img,.cp")) lx.close(); });
  lx.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") show(k + 1); if (e.key === "ArrowLeft") show(k - 1); });
}
const fill = (r) => r.style.setProperty("--v", ((r.value - r.min) / (r.max - r.min)) * 100 + "%");

/* roll planner */
const pf = $("[data-plan]"); if (pf) { let len = 15, id = "colour"; const c = $("#pl-c"), m = $("#pl-m"), n = $("#pl-n"); let rolls = 0;
  const calc = () => { const cars = Math.max(0, +c.value || 0), per = Math.max(0, +m.value || 0), mo = +n.value, tot = cars * per * mo; rolls = Math.ceil(tot / len); $("[data-pn]").textContent = mo; $("[data-pr]").textContent = rolls === 1 ? "1 roll" : `${rolls} rolls`; $("[data-pt]").textContent = `${cars * mo} cars, ${tot.toLocaleString("en")} m of film`; fill(n); };
  pf.addEventListener("input", calc); pf.addEventListener("click", (e) => { const b = e.target.closest("[data-len]"); if (!b) return; len = +b.dataset.len; id = b.dataset.id; press($$("[data-len]", pf), b); calc(); });
  pf.addEventListener("submit", (e) => { e.preventDefault(); if (!rolls) return; setN(id, rolls); toast(`${id === "colour" ? "Colour PPF" : "Vinyl wrap"}: ${rolls} ${rolls === 1 ? "roll" : "rolls"} on your sheet.`); }); calc(); }

/* tint viewer: transmitted light is linear, screens are not */
const vb = $("[data-vlt]"); if (vb) { const r = $("#vl"), p = $(".vlt i", vb), t = $("[data-vn]"); const go = () => { p.style.opacity = (1 - Math.pow(r.value / 100, 1 / 2.2)).toFixed(3); t.textContent = r.value + "% VLT"; fill(r); }; r.addEventListener("input", go); go(); }

/* export desk */
const dk = $("[data-desk]"); if (dk) {
  const b = $(".db", dk), pn = $(".dp", dk), log = $("[data-log]", dk), fm = $("form", dk), inp = $("input", fm), clk = $("[data-clock]", dk), hi = $("[data-hi]", dk), nx = $("[data-next]", dk), done = new Set(); let ct, busy = 0;
  const time = () => (clk.textContent = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Shanghai", hour: "2-digit", minute: "2-digit" }).format(new Date()) + " in Qingyuan"); time();
  const open = (o) => { dk.classList.toggle("on", o); b.setAttribute("aria-expanded", o); b.setAttribute("aria-label", o ? "Close the export desk" : "Ask the export desk"); pn.setAttribute("aria-hidden", !o); clearInterval(ct); if (o) { time(); ct = setInterval(time, 20000); if (!phone) inp.focus({ preventScroll: true }); } };
  b.addEventListener("click", () => open(!dk.classList.contains("on"))); $$("[data-desk-x]", dk).forEach((x) => x.addEventListener("click", () => { open(false); b.focus({ preventScroll: true }); })); dk.addEventListener("keydown", (e) => { if (e.key === "Escape") { open(false); b.focus(); } }); document.addEventListener("pointerdown", (e) => !dk.contains(e.target) && dk.classList.contains("on") && open(false));
  /* swipe the sheet down to close it */
  { const h = $(".dh", dk); let y0 = null, dy = 0; h.addEventListener("touchstart", (e) => { y0 = e.touches[0].clientY; dy = 0; pn.style.transition = "none"; }, { passive: true }); h.addEventListener("touchmove", (e) => { if (y0 === null) return; dy = Math.max(0, e.touches[0].clientY - y0); pn.style.transform = `translateY(${dy}px)`; }, { passive: true }); h.addEventListener("touchend", () => { pn.style.transition = pn.style.transform = ""; if (dy > 90) open(false); y0 = null; }); }
  const end = () => log.scrollTo({ top: log.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  const say = (t, me) => { const p = document.createElement("div"); p.className = me ? "ms me" : "ms"; if (me) p.textContent = t; else p.innerHTML = t; log.append(p); end(); return p; };
  const wa = (q) => `https://wa.me/${SITE.wa}?text=${encodeURIComponent("Hello Carlise, " + q)}`;
  const find = (q) => { const w = q.toLowerCase().match(/[a-z]+/g) || []; let best = -1, top = 1; DESK.forEach((d, i) => { const ks = d[1].split(" "), n = w.reduce((a, x) => a + (ks.includes(x) ? (x.length > 3 ? 2 : 1) : 0), 0); if (n > top) { top = n; best = i; } }); return best; };
  const next = () => { const l = DESK.map((_, i) => i).filter((i) => !done.has(i)).slice(0, 5); nx.hidden = !l.length; nx.innerHTML = l.map((i) => `<button type="button" data-ask="${i}">${DESK[i][0]}</button>`).join(""); nx.scrollLeft = 0; end(); };
  const ask = (q, i) => { hi.hidden = true; say(q, true); if (i >= 0) done.add(i); const n = ++busy, d = document.createElement("div"); d.className = "ms ty"; d.setAttribute("aria-label", "Writing"); d.innerHTML = "<i></i><i></i><i></i>"; log.append(d); end(); nx.hidden = true;
    setTimeout(() => { d.remove(); if (n < busy - 3) return; say(i >= 0 ? DESK[i][2] : `I don't have an answer for that one. <a href="${wa(q)}" target="_blank" rel="noopener">Send it to export sales on WhatsApp</a> and a person will reply.`); next(); }, reduce ? 0 : 620); };
  dk.addEventListener("click", (e) => { const c = e.target.closest("[data-ask]"); if (c) ask(DESK[+c.dataset.ask][0], +c.dataset.ask); });
  $("[data-desk-new]", dk).addEventListener("click", () => { $$(".ms", log).forEach((m) => m.remove()); done.clear(); hi.hidden = false; nx.hidden = true; log.scrollTop = 0; });
  fm.addEventListener("submit", (e) => { e.preventDefault(); const q = inp.value.trim(); if (!q) return; inp.value = ""; ask(q, find(q)); });
}

/* themed dropdown on top of a native select */
$$("select[data-dd]").forEach((s) => {
  const w = document.createElement("div"); w.className = "dd"; s.after(w); s.classList.add("vh"); s.tabIndex = -1; s.setAttribute("aria-hidden", "true");
  const b = document.createElement("button"); b.type = "button"; b.className = "in"; b.id = s.id + "-b"; b.setAttribute("role", "combobox"); b.setAttribute("aria-haspopup", "listbox"); b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-labelledby", `${s.id}-l ${s.id}-b`); b.setAttribute("aria-controls", s.id + "-u"); $(`label[for="${s.id}"]`).htmlFor = b.id;
  const u = document.createElement("ul"); u.role = "listbox"; u.id = s.id + "-u"; u.setAttribute("aria-labelledby", s.id + "-l"); [...s.options].forEach((o, i) => { const l = document.createElement("li"); l.role = "option"; l.id = `${s.id}-${i}`; l.textContent = o.text; u.append(l); }); w.append(b, u);
  let at = 0; const li = [...u.children]; const show = () => { b.firstChild ? (b.firstChild.data = s.options[s.selectedIndex].text) : b.append(s.options[s.selectedIndex].text); li.forEach((l, i) => l.setAttribute("aria-selected", i === s.selectedIndex)); }; show();
  const move = (i) => { at = (i + li.length) % li.length; li.forEach((l, k) => l.classList.toggle("at", k === at)); b.setAttribute("aria-activedescendant", li[at].id); };
  const open = (o) => { w.classList.toggle("on", o); b.setAttribute("aria-expanded", o); if (o) move(s.selectedIndex); else b.removeAttribute("aria-activedescendant"); }; const choose = (i) => { s.selectedIndex = i; show(); open(false); s.dispatchEvent(new Event("change", { bubbles: true })); };
  b.addEventListener("click", () => open(!w.classList.contains("on"))); u.addEventListener("click", (e) => { const i = li.indexOf(e.target.closest("li")); if (i >= 0) { choose(i); b.focus(); } }); u.addEventListener("pointermove", (e) => { const i = li.indexOf(e.target.closest("li")); if (i >= 0 && i !== at) move(i); });
  b.addEventListener("keydown", (e) => { const o = w.classList.contains("on"); if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); o ? move(at + (e.key === "ArrowDown" ? 1 : -1)) : open(true); } else if (o && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); choose(at); } else if (e.key === "Escape") open(false); else if (e.key.length === 1) { const i = li.findIndex((l) => l.textContent.toLowerCase().startsWith(e.key.toLowerCase())); if (i >= 0) { open(true); move(i); } } });
  document.addEventListener("pointerdown", (e) => !w.contains(e.target) && open(false)); b.addEventListener("blur", () => setTimeout(() => !w.contains(document.activeElement) && open(false), 120));
});

/* videos play only while visible */
const vio = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting: on }) => { if (on && !v.dataset.off) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); }), { threshold: 0.35 });
$$("video[data-src]").forEach((v) => { const b = v.parentNode.querySelector(".pp"); const set = (on) => { b?.setAttribute("aria-pressed", on); b?.setAttribute("aria-label", on ? "Pause video" : "Play video"); }; if (reduce) { v.dataset.off = 1; set(false); } vio.observe(v); b?.addEventListener("click", () => { if (v.paused) { delete v.dataset.off; if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); set(true); } else { v.dataset.off = 1; v.pause(); set(false); } }); });

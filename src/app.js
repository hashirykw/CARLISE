/* Carlise V3 behaviour. Built by Nexlyr Solutions. */
import { LINES, SITE } from "./data.mjs";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const emit = (n, detail) => dispatchEvent(new CustomEvent("carlise:" + n, { detail }));
const CONFIG = { gaId: "" }; // Google Analytics ID, e.g. "G-XXXX". Loads only after consent.

$$("[data-year]").forEach((n) => (n.textContent = new Date().getFullYear()));
$$("[data-today]").forEach((n) => (n.textContent = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })));

/* theme: the tunnel lights switch on */
const tb = $("[data-theme-toggle]"), sync = () => tb?.setAttribute("aria-checked", String(root.dataset.theme !== "dark")); sync();
const setTheme = (t) => { root.dataset.theme = t; store.set("cl-theme", t); };
let seen = root.dataset.theme || "light"; const themed = () => { const t = root.dataset.theme || "light"; if (t !== seen) { seen = t; sync(); emit("theme", t); } }; new MutationObserver(themed).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
tb?.addEventListener("click", () => { const t = root.dataset.theme === "dark" ? "light" : "dark"; document.startViewTransition && !reduce ? document.startViewTransition(() => setTheme(t)) : setTheme(t); });

/* menu */
const bg = $(".burger"), mn = $("#mnav");
const menu = (o) => { bg.setAttribute("aria-expanded", o); bg.setAttribute("aria-label", o ? "Close menu" : "Open menu"); mn.classList.toggle("on", o); document.body.style.overflow = o ? "hidden" : ""; };
bg?.addEventListener("click", () => menu(bg.getAttribute("aria-expanded") !== "true")); mn?.addEventListener("click", (e) => e.target.closest("a") && menu(false)); addEventListener("keydown", (e) => e.key === "Escape" && mn?.classList.contains("on") && (menu(false), bg.focus()));

/* cookies */
const ck = $("[data-ck]"); let consent = store.get("cl-consent");
const ga = () => { if (consent !== "all" || !CONFIG.gaId || window.gtag) return; const s = document.createElement("script"); s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + CONFIG.gaId; document.head.append(s); window.dataLayer = []; window.gtag = function () { dataLayer.push(arguments); }; gtag("js", new Date()); gtag("config", CONFIG.gaId); };
if (!consent) setTimeout(() => ck.classList.add("on"), 2200); ga();
ck.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const set = $("[data-ck-set]", ck);
  if ("ckMore" in b.dataset) { if (set.hidden) { set.hidden = false; b.textContent = "Save choice"; return; } consent = $("#ck-an").checked ? "all" : "none"; } else consent = b.dataset.ckV;
  store.set("cl-consent", consent); ck.classList.remove("on"); ga(); });
$("[data-ck-open]")?.addEventListener("click", () => ck.classList.add("on"));

/* headings stretch into width, line by line, the way film is pulled over a panel */
const stretch = (h) => {
  const text = h.textContent, r = document.createRange(), n = h.firstChild; if (!n || n.nodeType !== 3 || h.childNodes.length > 1) return;
  const lines = []; let topY = null, cur = ""; text.split(/(\s+)/).reduce((i, w) => { if (w.trim()) { r.setStart(n, i); r.setEnd(n, i + w.length); const y = Math.round(r.getBoundingClientRect().top); if (topY !== null && Math.abs(y - topY) > 6) { lines.push(cur); cur = ""; } topY = y; } cur += w; return i + w.length; }, 0); lines.push(cur);
  const H = h.offsetHeight; h.style.minHeight = H + "px"; h.setAttribute("aria-label", text); h.innerHTML = lines.map((l) => `<span class="ln" aria-hidden="true">${l.trim().replace(/&/g, "&amp;")}</span>`).join("");
  const an = $$(".ln", h).map((l, i) => l.animate([{ fontStretch: "75%", opacity: 0, letterSpacing: "-.06em" }, { opacity: 1, offset: 0.35 }, { fontStretch: "118%", opacity: 1, letterSpacing: "-.032em" }], { duration: 1050, delay: i * 90, easing: "cubic-bezier(.16,.84,.24,1)", fill: "both" }));
  Promise.allSettled(an.map((a) => a.finished)).then(() => { h.textContent = text; h.removeAttribute("aria-label"); h.style.minHeight = ""; });
};
if (!reduce && "animate" in Element.prototype) document.fonts.ready.then(() => { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); stretch(e.target); } }), { rootMargin: "0px 0px -12% 0px" }); $$("[data-stretch]").forEach((h) => io.observe(h)); });

/* 3D scenes load when they come near */
/* devices that would draw WebGL on the CPU get the rendered stills instead of a slideshow */
const gl = (() => { try { const c = document.createElement("canvas").getContext("webgl2"); if (!c) return false; const x = c.getExtension("WEBGL_debug_renderer_info"), n = x ? c.getParameter(x.UNMASKED_RENDERER_WEBGL) : ""; c.getExtension("WEBGL_lose_context")?.loseContext(); return window.__gl || !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(n); } catch { return false; } })(), live = {};
if (!gl) root.classList.add("no3d");
const start = (el) => { const n = el.dataset.scene; if (live[n]) return live[n]; return (live[n] = import(new URL(`js/3d/${n}.js`, document.baseURI).href).then((m) => m.default(el)).catch((e) => { console.warn("3D unavailable:", n, e.message); })); };
if (gl) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); start(e.target); } }), { rootMargin: "700px 0px" });
  $$("[data-scene]").forEach((el) => { if ("eager" in el.dataset) { const go = () => (window.requestIdleCallback || setTimeout)(() => start(el), { timeout: 900 }); document.readyState === "complete" ? go() : addEventListener("load", go); } else io.observe(el); });
}

/* smooth wheel scrolling on desktop */
let lenis; if (!reduce && matchMedia("(pointer:fine)").matches) import(new URL("js/lenis.js", document.baseURI).href).then(({ default: L }) => { lenis = new L({ lerp: 0.11, wheelMultiplier: 1 }); const f = (t) => { lenis.raf(t); requestAnimationFrame(f); }; requestAnimationFrame(f); }).catch(() => {});
document.addEventListener("click", (e) => { const a = e.target.closest('a[href^="#"]'); if (!a || a.hash.length < 2) return; const t = $(a.hash); if (!t) return; e.preventDefault(); lenis ? lenis.scrollTo(t, { offset: a.hash === "#quote" ? 0 : -90, duration: 1.4 }) : t.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); t.tabIndex = -1; t.focus({ preventScroll: true }); });

/* scroll story */
const story = $("[data-story]"), ui = $("[data-line-ui]");
if (story && gl) {
  const beats = $$(".beat", ui), hol = $(".hollow", ui), li = $$(".lay li", ui), svg = $(".lead-lines", ui), gs = $$("g", svg);
  const W = [[-1, -1, 0.09, 0.16], [0.25, 0.31, 0.61, 0.67], [0.78, 0.86, 2, 3]], cl = (v) => Math.min(1, Math.max(0, v));
  const paint = (p) => {
    beats.forEach((b, i) => { const [a, c, d, e] = W[i]; const o = Math.min(a < 0 ? 1 : cl((p - a) / (c - a)), cl((e - p) / (e - d))); b.style.opacity = o; b.style.visibility = o > 0.01 ? "visible" : "hidden"; b.style.transform = `translateY(${(p < c ? 1 - o : o - 1) * 34}px)`; });
    const h = cl((p - 0.72) / 0.12); hol.style.opacity = h; hol.style.fontStretch = 75 + 50 * h + "%";
    const on = [p > 0.29, p > 0.35, p > 0.42, p > 0.49]; const cur = on.lastIndexOf(true); li.forEach((l, i) => { l.classList.toggle("on", on[i]); l.classList.toggle("cur", i === Math.max(0, cur)); });
  };
  const pr = () => { const r = story.getBoundingClientRect(); return cl(-r.top / Math.max(1, r.height - innerHeight)); };
  let q = 0; const tick = () => { q = 0; paint(pr()); }; addEventListener("scroll", () => (q ||= requestAnimationFrame(tick)), { passive: true }); addEventListener("resize", tick); tick();
  ui.addEventListener("line", ({ detail: { p, anchors, shut } }) => {
    if (innerWidth < 761 || innerWidth <= innerHeight * 1.25) return; const b = ui.getBoundingClientRect();
    gs.forEach((g, i) => { const on = p > [0.29, 0.35, 0.42, 0.49][i] && p < 0.64; g.style.opacity = on ? Math.min(1, shut * 1.2) : 0; if (!on) return; const r = li[i].getBoundingClientRect(), x0 = r.right - b.left + 14, y0 = r.top - b.top + 27, a = anchors[i], mx = Math.max(x0 + 20, a.x - 46); g.firstElementChild.setAttribute("d", `M${x0} ${y0}H${mx - Math.abs(a.y - y0) * 0.5 > x0 ? mx - Math.abs(a.y - y0) * 0.5 : x0 + 10}L${mx} ${a.y}H${a.x}`); g.lastElementChild.setAttribute("cx", a.x); g.lastElementChild.setAttribute("cy", a.y); });
  });
}
const press = (list, b) => list.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
const films = $$("[data-film]"); films.forEach((b) => b.addEventListener("click", () => { press(films, b); $("[data-film-name]").textContent = b.ariaLabel || b.getAttribute("aria-label"); emit("film", b.dataset.film); }));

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
const sheetText = () => { const v = (i) => $("#" + i)?.value.trim() || ""; const rows = LINES.filter((l) => Q.n[l.id] > 0).map((l) => `- ${l.name}: ${Q.n[l.id]} ${l.unit}${l.id === "colour" && Object.keys(Q.c).length ? ` (${Object.entries(Q.c).map(([a, b]) => `${a} × ${b}`).join(", ")})` : ""}`); return [`Hello Carlise, please quote:`, rows.length ? rows.join("\n") : "- Catalogue and trade price list", "", v("q-co") && `Company: ${v("q-co")}`, v("q-ct") && `Country: ${v("q-ct")}`, v("q-em") && `Email: ${v("q-em")}`, v("q-ty") && `We are: ${v("q-ty")}`, v("q-dt") && `Delivery: ${v("q-dt")}`, v("q-no") && `Notes: ${v("q-no")}`].filter((x) => x !== false && x !== "").join("\n"); };
function draw() {
  if (!qf) return; let rolls = 0, lines = 0, days = -1, lead = "Add a film";
  LINES.forEach((l) => { const n = Q.n[l.id] || 0, r = $(`[data-row="${l.id}"]`, qf), i = $("input", r), s = $("[data-state]", r); if (document.activeElement !== i) i.value = n; if (n) { lines++; if (l.unit === "rolls") rolls += n; if (l.days > days) { days = l.days; lead = l.id === "arch" ? "Per project" : l.lead; } }
    s.className = !n || !l.min ? "" : n < l.min ? "lo" : "ok"; s.textContent = !n ? (l.min ? `Minimum ${l.moq}` : "Quoted per project") : l.min ? (n < l.min ? `Under the usual ${l.moq}. You can still ask.` : `Meets the minimum. ${l.lead === "Ships from stock" ? "Ships from stock" : "Made in " + l.lead}.`) : `${n} m², quoted per project.`; });
  $('[data-sum="rolls"]').textContent = rolls; $('[data-sum="lines"]').textContent = lines; $('[data-sum="lead"]').textContent = lead;
  const t = encodeURIComponent(sheetText()); $('[data-send="wa"]').href = `https://wa.me/${SITE.wa}?text=${t}`; $('[data-send="mail"]').href = `mailto:${SITE.email}?subject=${encodeURIComponent("Quote request")}&body=${t}`;
}
const setN = (id, n) => { Q.n[id] = Math.max(0, Math.min(9999, Math.round(n) || 0)); if (id === "colour" && !Q.n[id]) Q.c = {}; saveQ(); };
if (qf) {
  if (Q.note) $("#q-no").value = Q.note; const kept = ["q-co", "q-ct", "q-em"]; try { const v = JSON.parse(sessionStorage.getItem("cl-who") || "{}"); kept.forEach((k) => v[k] && ($("#" + k).value = v[k])); qf.addEventListener("input", () => sessionStorage.setItem("cl-who", JSON.stringify(Object.fromEntries(kept.map((k) => [k, $("#" + k).value]))))); } catch {} const em = $("#q-em"), er = $("#q-err"), sy = $("[data-say]");
  $$("[data-row]", qf).forEach((r) => { const l = LINES.find((x) => x.id === r.dataset.row), i = $("input", r); r.addEventListener("click", (e) => { const d = e.target.dataset?.d; if (!d) return; const n = Q.n[l.id] || 0; setN(l.id, +d > 0 && !n && l.min > 1 ? l.min : +d < 0 && n === l.min && l.min > 1 ? 0 : n + d * l.step); }); i.addEventListener("input", () => setN(l.id, +i.value)); i.addEventListener("focus", () => i.select()); i.addEventListener("blur", draw); });
  qf.addEventListener("input", (e) => { if (e.target.id === "q-no") Q.note = e.target.value, store.set("cl-quote", JSON.stringify(Q)); if (e.target.id === "q-em" && !er.hidden && em.validity.valid) { er.hidden = true; em.removeAttribute("aria-invalid"); } draw(); }); qf.addEventListener("change", draw); qf.addEventListener("submit", (e) => e.preventDefault());
  $$("[data-send]", qf).forEach((b) => b.addEventListener("click", async (e) => { draw(); const bad = b.dataset.send !== "copy" && (!em.value ? "Add your email so export sales can reply." : !em.validity.valid ? "Enter an email like name@company.com." : ""); if (bad) { e.preventDefault(); er.textContent = bad; er.hidden = false; em.setAttribute("aria-invalid", "true"); em.focus(); return; }
    if (b.dataset.send === "copy") { try { await navigator.clipboard.writeText(sheetText()); sy.textContent = "Copied. Paste it into any chat or email."; } catch { sy.textContent = "Copying is blocked here. Use WhatsApp or email instead."; } } else sy.textContent = b.dataset.send === "wa" ? "WhatsApp is opening with your sheet. Press send there." : "Your email app is opening with your sheet. Press send there."; }));
}
document.addEventListener("click", (e) => { const b = e.target.closest("[data-add]"); if (!b) return; const l = LINES.find((x) => x.id === b.dataset.add), c = b.dataset.colour, n = Q.n[l.id] || 0; if (c) { Q.c[c] = (Q.c[c] || 0) + 1; setN(l.id, n + 1); } else setN(l.id, n ? n + l.step : l.min || l.step); toast(`${c || l.name}: ${Q.n[l.id]} ${l.unit}${c ? " of colour PPF" : ""} on your sheet.`.replace("1 rolls", "1 roll")); });
saveQ();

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

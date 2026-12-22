// Shared 3D toolkit: renderer, studio environments, the strip-light film shader, mounting and pausing.
import * as THREE from "three";
export { THREE };

export const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (p, a, b) => clamp((p - a) / (b - a));
export const ease = (t) => t * t * (3 - 2 * t);
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

/* ---------- stock colours (names from Carlise's own catalogue) ---------- */
export const FILMS = {
  "ferrari-red": { name: "Ferrari Red", c: "#c1030f", s: "#8f0212", m: 0.0, r: 0.2 },
  "nardo-grey": { name: "Nardo Grey", c: "#83888c", s: "#6c7175", m: 0.0, r: 0.24 },
  "midnight-purple": { name: "Midnight Purple", c: "#2a0f4a", s: "#4a1a78", m: 0.55, r: 0.28 },
  "sapphire-blue": { name: "Sapphire Blue", c: "#0a2ea8", s: "#05175c", m: 0.45, r: 0.26 },
  chameleon: { name: "Chameleon", c: "#4a1391", s: "#009c8d", m: 0.6, r: 0.24, k: 1 },
  "emerald-green": { name: "Emerald Green", c: "#04482b", s: "#0a6b3c", m: 0.45, r: 0.26 },
  "champagne-gold": { name: "Champagne Gold", c: "#b38f62", s: "#8a6a42", m: 0.6, r: 0.3 },
  "mclaren-orange": { name: "McLaren Orange", c: "#ee5a06", s: "#c43f02", m: 0.0, r: 0.2 },
  "sunflower-yellow": { name: "Sunflower Yellow", c: "#f2ab00", s: "#d18a00", m: 0.0, r: 0.2 },
  "tiffany-blue": { name: "Tiffany Blue", c: "#45bdb8", s: "#2d9b98", m: 0.0, r: 0.22 },
};

/* ---------- renderer ---------- */
export function makeRenderer(host) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  r.toneMapping = THREE.NeutralToneMapping;
  r.toneMappingExposure = 1;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  r.setClearColor(0, 0);
  r.domElement.setAttribute("aria-hidden", "true");
  host.appendChild(r.domElement);
  return r;
}

/* ---------- environments: a dark inspection tunnel and a white clean room ---------- */
export function studio(renderer, theme) {
  const s = new THREE.Scene();
  const dark = theme === "dark";
  s.background = new THREE.Color(dark ? 0x050505 : 0x8f9193);
  const box = (w, h, d, x, y, z, k) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k) }));
    m.position.set(x, y, z); s.add(m);
  };
  if (dark) {
    box(5, 0.1, 9, 0, 7, 0, 0.7);
    box(0.1, 7, 0.9, -8, 2, 3, 9); box(0.1, 7, 0.6, 8, 2, -2, 6);
    box(16, 2.4, 0.1, 0, 3.4, 9, 0.55); box(16, 5, 0.1, 0, 3, -9, 0.12);
    box(18, 0.1, 18, 0, -5, 0, 0.03);
  } else {
    box(20, 0.1, 20, 0, 7, 0, 0.34); box(7, 0.1, 5, 1, 6.6, 1, 1.5);
    box(0.1, 8, 3, -8, 2, 3, 0.05); box(0.1, 8, 2.4, -8, 2, -1.5, 4); box(0.1, 8, 3, 8, 2, -3, 0.05); box(0.1, 8, 1.6, 8, 2, 1, 3.4); // black flags give gloss its edges
    box(16, 6, 0.1, 0, 2, 9, 0.8); box(16, 6, 0.1, 0, 2, -9, 0.5);
    box(18, 0.1, 18, 0, -5, 0, 0.75);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.02);
  pm.dispose();
  s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return rt;
}

/* ---------- strip lights with real parallax ----------
   An environment map is infinitely far away, so flat film would look dead under it. This adds a ceiling
   of tube lights at a finite height and intersects each reflected ray with it, the way an inspection
   tunnel reads a panel. Every glossy material in the site shares these uniforms per scene. */
export const makeTunnel = () => ({
  uTime: { value: 0 }, uLamp: { value: 1 }, uGlow: { value: 0.12 }, uCeil: { value: 5.2 }, uShiftL: { value: new THREE.Vector2() }, uYaw: { value: 0.35 }, uWallK: { value: 0 },
});
export function gloss(mat, tun, { lamp = 1, soft = 0.06, wob = 0, peel = 0.004, shift = null, k = 0 } = {}) {
  const u = {
    uK: { value: lamp }, uSoft: { value: soft }, uWob: { value: wob }, uPeel: { value: peel },
    uShift: { value: new THREE.Color(shift || mat.color) }, uShiftK: { value: k },
  };
  mat.userData.u = u;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, tun, u);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvec4 wpT = vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwpT = instanceMatrix * wpT;\n#endif\nvWP = (modelMatrix * wpT).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vWP;
      uniform float uTime,uLamp,uGlow,uCeil,uYaw,uWallK,uK,uSoft,uWob,uPeel,uShiftK; uniform vec2 uShiftL; uniform vec3 uShift;
      float hh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
      float tube(vec2 q, float sp, float w, float soft, float t, float n, float len){
        float cell=floor(q.x/sp+.5), a=abs(q.x-cell*sp), fw=fwidth(q.x); fw=fw>sp*.5?sp:fw;
        float sf=soft*(.6+t*.05)+fw*.8;
        float on=smoothstep(w+sf,w-sf*.35,a)*min(1.,w*3./(fw+.0001))+uGlow*exp(-a*a/(.12+soft*1.2));
        on*=smoothstep(n+.6,n-.4,abs(cell))*smoothstep(len,len*.5,abs(q.y));
        return on*smoothstep(sp*.9,sp*.25,fw);
      }
      float tubes(vec3 wp, vec3 R, float soft){
        float r=0.;
        if(R.y>.02){ float t=(uCeil-wp.y)/R.y; vec2 q=wp.xz+R.xz*t+uShiftL; float c=cos(uYaw),s=sin(uYaw); q=mat2(c,-s,s,c)*q; r+=tube(q,2.3,.085,soft,t,4.,30.)+.03*smoothstep(16.,2.,length(q)); }
        if(uWallK>0. && R.z>.02){ float t=(7.-wp.z)/R.z; vec2 q=wp.xy+R.xy*t; q.x+=uShiftL.x*.8; r+=uWallK*tube(q,3.1,.16,soft*1.3,t,3.,12.); }
        return r;
      }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        { vec3 Vc=normalize(vViewPosition); float nv=clamp(abs(dot(normalize(vNormal),Vc)),0.,1.);
          diffuseColor.rgb=mix(diffuseColor.rgb,uShift*(1.+uShiftK*.5),pow(1.-nv,mix(2.4,1.1,uShiftK))*mix(.35,1.,uShiftK)); }`)
      .replace("#include <opaque_fragment>", `
        { vec3 Vw=normalize(cameraPosition-vWP); vec3 Nw=inverseTransformDirection(normal,viewMatrix);
          Nw.x+=uWob*(sin(vWP.x*7.3+1.)+.6*sin(vWP.x*17.1)+.35*sin(vWP.x*41.));
          vec2 pq=vWP.xz*1.7+vWP.y*1.3; Nw+=uPeel*vec3(sin(pq.x*1.9+sin(pq.y*1.3)*1.4),0.,sin(pq.y*2.3+sin(pq.x*1.1)*1.6))*1.6; Nw=normalize(Nw);
          float nv=clamp(dot(Nw,Vw),0.,1.); float F=.045+.955*pow(1.-nv,5.);
          float L=tubes(vWP,reflect(-Vw,Nw),uSoft)*uLamp*uK;
          outgoingLight+=vec3(1.,.985,.96)*L*F*20.;
          #ifdef OPAQUE
          #else
            diffuseColor.a=clamp(diffuseColor.a+L*F*7.,0.,1.);
          #endif
        }
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => "carlise-gloss" + (mat.transparent ? "t" : "o");
  return mat;
}

/* film material that can glide between stock colours */
export function filmMaterial(tun, id = "ferrari-red", opt = {}) {
  const f = FILMS[id];
  const m = new THREE.MeshPhysicalMaterial({ color: f.c, metalness: f.m, roughness: f.r, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 0.9, ...opt.mat });
  gloss(m, tun, { lamp: opt.lamp ?? 1, soft: opt.soft ?? 0.07, wob: opt.wob ?? 0, peel: opt.peel ?? 0.006, shift: f.s, k: f.k || 0 });
  m.userData.to = f; m.userData.cc = new THREE.Color(f.c); m.userData.ss = new THREE.Color(f.s);
  m.userData.set = (nid) => { const n = FILMS[nid]; if (!n) return; m.userData.to = n; m.userData.cc.set(n.c); m.userData.ss.set(n.s); };
  m.userData.step = (dt) => {
    const k = 1 - Math.exp(-5 * dt), n = m.userData.to, u = m.userData.u;
    m.color.lerp(m.userData.cc, k); u.uShift.value.lerp(m.userData.ss, k);
    u.uShiftK.value = lerp(u.uShiftK.value, n.k || 0, k); m.metalness = lerp(m.metalness, n.m, k); m.roughness = lerp(m.roughness, n.r, k);
  };
  return m;
}

export const canvasTex = (w, h, draw, srgb = true) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { c, g: c.getContext("2d"), draw }; return t;
};
export const DISPLAY = '"Mona Sans", "Arial Black", sans-serif';
export function wide(g, weight, px) { g.font = `${weight} ${px}px ${DISPLAY}`; try { g.fontStretch = "expanded"; } catch {} }

/* the Carlise mark as paths would need the source file, so the supplied logo image is used for prints */
let logoP; export const logo = () => (logoP ||= new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = new URL("../../img/logo-word-light.png", import.meta.url).href; }));

/* wound edge of a roll: fine concentric film layers */
export const edgeTex = (inner) => canvasTex(1024, 1024, (g, w) => {
  const c = w / 2; g.fillStyle = "#777"; g.fillRect(0, 0, w, w);
  for (let r = c; r > c * inner; r -= 1.1) { const v = 176 + Math.sin(r * 0.09) * 12 + (Math.random() - 0.5) * 46; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 1.6; g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); }
});

/* a wound roll: film surface, layered edges, core, core plug */
export function makeRoll({ R, W, core, film, edgeColor = "#ffffff", coreColor = 0x101113, segs = 128 }) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, W, segs, 1, true), film); body.rotation.z = Math.PI / 2; g.add(body);
  const et = edgeTex(core / R);
  const edge = new THREE.MeshPhysicalMaterial({ color: edgeColor, map: et, bumpMap: et, bumpScale: 0.25, roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.3 });
  const ringG = new THREE.RingGeometry(core, R, segs, 1); const uv = ringG.attributes.uv, po = ringG.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, po.getX(i) / R / 2 + 0.5, po.getY(i) / R / 2 + 0.5);
  const cm = new THREE.MeshPhysicalMaterial({ color: coreColor, roughness: 0.42, clearcoat: 0.5, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(ringG, edge); e.position.x = (s * W) / 2; e.rotation.y = (s * Math.PI) / 2; g.add(e);
  }
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(core, core, W + R * 0.22, 64, 1, true), cm); tube.rotation.z = Math.PI / 2; g.add(tube);
  const inn = new THREE.Mesh(new THREE.CylinderGeometry(core * 0.84, core * 0.84, W + R * 0.22, 64, 1, true), cm); inn.rotation.z = Math.PI / 2; g.add(inn);
  for (const s of [-1, 1]) { const lip = new THREE.Mesh(new THREE.RingGeometry(core * 0.84, core, 64), cm); lip.position.x = s * (W / 2 + R * 0.11); lip.rotation.y = (s * Math.PI) / 2; g.add(lip); }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = { body, edge };
  return g;
}

/* ---------- mounting: built in short steps while the page is still, paused when hidden, one frame when motion is reduced ---------- */
let moved = -1e9; addEventListener("scroll", () => (moved = performance.now()), { passive: true });
const quiet = () => performance.now() - moved > 220;
const still = () => new Promise((ok) => { const t = () => (!quiet() ? setTimeout(t, 90) : window.requestIdleCallback ? requestIdleCallback(() => (quiet() ? ok() : t()), { timeout: 400 }) : setTimeout(() => (quiet() ? ok() : t()), 30)); t(); });
export function mount(host, make) {
  const small = innerWidth < 760, now = !!window.__still;
  let theme = document.documentElement.dataset.theme || "light", renderer, api, env, ctl;
  const steps = [
    () => { renderer = makeRenderer(host); },
    () => { api = make({ renderer, host, small, theme }); if (small) api.scene.traverse((o) => { if (o.isLight && o.shadow) o.shadow.mapSize.set(1024, 1024); }); },
    () => { env = studio(renderer, api.env || theme); api.scene.environment = env.texture; api.setTheme?.(theme); },
    () => { const w = host.clientWidth || 1, h = host.clientHeight || 1; renderer.setPixelRatio(dpr()); renderer.setSize(w, h, false); api.resize?.(w, h); },
  ];
  const dpr = () => Math.min(devicePixelRatio || 1, small ? 1.4 : 1.75);
  const run = () => {
    let vis = false, raf = 0, last = 0, w = 0, h = 0, slow = 0, q = 1, odd = 0;
    const size = () => {
      const nw = host.clientWidth, nh = host.clientHeight; if (!nw || !nh || (nw === w && nh === h && q === size.q)) return;
      w = nw; h = nh; size.q = q; renderer.setPixelRatio(dpr() * q); renderer.setSize(w, h, false); api.resize?.(w, h); if (reduce || !vis) once();
    };
    const once = () => { api.update?.(0.016, performance.now() / 1000, true); renderer.render(api.scene, api.camera); };
    const loop = (t) => {
      if (!vis || document.hidden) { raf = 0; return; }
      raf = requestAnimationFrame(loop);
      if (small && t - moved < 140 && (odd ^= 1)) return; // phones: give every other frame to the scroll
      const raw = (t - last) / 1000; last = t; const dt = Math.min(raw, 0.05);
      // lower the resolution step by step if the device cannot keep up
      if (raw < 0.3) { slow = raw > (small && t - moved < 200 ? 0.05 : 0.034) ? slow + 1 : Math.max(0, slow - 1); if (slow > 24 && q > 0.6) { q -= 0.2; slow = 0; size(); } }
      api.update?.(dt, t / 1000, false); renderer.render(api.scene, api.camera);
    };
    const go = () => { if (!raf && vis && !document.hidden && !window.__still) { last = performance.now(); raf = requestAnimationFrame(loop); } };
    new ResizeObserver(size).observe(host); size();
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) reduce ? once() : go(); }, { rootMargin: "40px" }).observe(host);
    document.addEventListener("visibilitychange", go);
    addEventListener("carlise:theme", (e) => {
      theme = e.detail; const old = env; env = studio(renderer, api.env || theme); api.scene.environment = env.texture; api.setTheme?.(theme); old.dispose(); if (reduce || !raf) once();
    });
    ctl = { ...api, once, frame(t = 0, dt = 0.016) { api.update?.(dt, t, true); renderer.render(api.scene, api.camera); }, renderer };
    host.__scene = ctl; host.classList.add("is-live"); return ctl;
  };
  if (now) { steps.forEach((f) => f()); return run(); }
  return (async () => {
    for (const f of steps) { await still(); f(); }
    const cur = document.documentElement.dataset.theme || "light"; if (cur !== theme) { theme = cur; env.dispose(); steps[2](); }
    api.update?.(0.016, 0, true); await renderer.compileAsync(api.scene, api.camera).catch(() => {});
    await still(); return run();
  })();
}

export function drag(host, { min = -0.7, max = 0.7, k = 0.006 } = {}) {
  const s = { x: 0, tx: 0, y: 0, ty: 0, on: false }; let px = 0, py = 0;
  host.addEventListener("pointerdown", (e) => { if (e.target.closest("button,input,a")) return; s.on = true; px = e.clientX; py = e.clientY; host.setPointerCapture(e.pointerId); });
  host.addEventListener("pointermove", (e) => { if (!s.on) return; s.tx = clamp(s.tx + (e.clientX - px) * k, min, max); s.ty = clamp(s.ty + (e.clientY - py) * k * 0.5, -0.25, 0.3); px = e.clientX; py = e.clientY; });
  const up = () => (s.on = false); host.addEventListener("pointerup", up); host.addEventListener("pointercancel", up);
  return s;
}

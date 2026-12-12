import * as THREE from "three";

export const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const lowPower = (navigator.connection && navigator.connection.saveData) || (navigator.deviceMemory && navigator.deviceMemory < 3);
export const POSTER = new URLSearchParams(location.search).has("poster");
export const lin = (hex) => new THREE.Color(hex);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const ease = (t) => 1 - Math.pow(1 - t, 3);

/* ---------- shared studio environment (softboxes → PMREM) ---------- */
export function studioEnv(renderer, accent = true) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x020202);
  const box = (w, h, x, y, z, ry, rx, c, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0); s.add(m);
  };
  box(6, 2.2, 0, 6, 0, 0, Math.PI / 2, 0xffffff, 3.2); // top softbox
  box(0.7, 7, -5, 1, 1.5, Math.PI / 2.4, 0, 0xffffff, 4.5); // left strip
  box(0.7, 7, 5, 1, 1.5, -Math.PI / 2.4, 0, 0xffffff, 3.2); // right strip
  box(4, 1.2, 0, 0.6, 6, Math.PI, 0, 0xffffff, 1.2); // front fill
  if (accent) box(0.5, 6, -3.5, 1, -4.5, Math.PI / 5, 0, 0xc71024, 6); // red rim strip
  box(10, 10, 0, -4, 0, 0, -Math.PI / 2, 0x0a0a0a, 1); // floor
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(s, 0.035).texture; pm.dispose();
  return tex;
}

export function radialTex(stops, size = 256) {
  const c = document.createElement("canvas"); c.width = c.height = size; const g = c.getContext("2d");
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function makeRenderer(canvasHost, { alpha = true } = {}) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha, powerPreference: "high-performance", preserveDrawingBuffer: POSTER });
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.18;
  r.setClearColor(0x000000, 0);
  canvasHost.appendChild(r.domElement);
  return r;
}

export function runWhenVisible(el, tick) {
  let vis = false, raf = 0, last = performance.now();
  const loop = (t) => { const dt = Math.min(0.05, (t - last) / 1000); last = t; tick(dt, t / 1000); raf = requestAnimationFrame(loop); };
  const start = () => { if (!raf && vis && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; vis ? start() : stop(); }, { rootMargin: "100px" }).observe(el);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
}


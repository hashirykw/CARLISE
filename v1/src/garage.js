import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { radialTex } from "./common.js";

/* =========================================================
   Carlise PPF studio: architectural facade outside,
   a detailing bay inside. Static parts are merged per
   material so the whole building costs a few dozen draws.
   ========================================================= */
export const G = { IW: 14, ID: 11, IH: 4.6, ZF: 3, DW: 5.6, DH: 3.4, H: 6.6, W: 34 };
const ROLLS = [0xb3121c, 0x3a1f5c, 0x6b6e72, 0x123a7a, 0x2c6b5f, 0x0f5a3a, 0xb89b6a, 0xe0561b, 0xe8b10f, 0x63c9c0, 0x101114];

const glow = (hex, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k) });

function canvasTex(w, h, draw, { srgb = true, repeat } = {}) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

function batcher(scene) {
  const groups = new Map(); const q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), m4 = new THREE.Matrix4();
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const g = geo.clone(); g.applyMatrix4(m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s));
    if (!groups.has(mat)) groups.set(mat, []); groups.get(mat).push(g);
  };
  const box = (w, h, d, x, y, z, mat, ry = 0) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, 0, ry, 0);
  const flush = () => { for (const [mat, list] of groups) { const mixed = list.some((g) => !g.index) && list.some((g) => g.index); const geos = mixed ? list.map((g) => (g.index ? g.toNonIndexed() : g)) : list; const mesh = new THREE.Mesh(mergeGeometries(geos), mat); mesh.matrixAutoUpdate = false; mesh.updateMatrix(); scene.add(mesh); geos.forEach((g) => g.dispose()); } groups.clear(); };
  return { add, box, flush };
}

/* ---------- wet ground: reflections stretch into vertical streaks and break up, like rain on asphalt ---------- */
const WetShader = {
  name: "WetReflector",
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
  vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec2 vP;
    #include <common>
    #include <logdepthbuf_pars_vertex>
    void main(){ vUv = textureMatrix * vec4(position, 1.0); vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    #include <logdepthbuf_vertex>
    }`,
  fragmentShader: `uniform vec3 color; uniform sampler2D tDiffuse; varying vec4 vUv; varying vec2 vP;
    #include <logdepthbuf_pars_fragment>
    float h21(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
    void main(){
      #include <logdepthbuf_fragment>
      float rough = vn(vP * 0.9) * 0.6 + vn(vP * 3.7) * 0.4;           // patchy wetness: some areas smear more
      float len = mix(0.006, 0.022, rough);
      float jx = (vn(vP * 22.0) - 0.5) * 0.004;                          // micro ripples
      vec3 acc = vec3(0.0); float ws = 0.0;
      for (int i = -7; i <= 7; i++) {
        float fi = float(i), w = exp(-fi * fi / 22.0);
        vec4 q = vUv; q.y += fi * len * vUv.w; q.x += jx * vUv.w;
        vec3 tx = texture2DProj(tDiffuse, q).rgb; if (!(tx.r >= 0.0 && tx.g >= 0.0 && tx.b >= 0.0) || q.w <= 0.0) { tx = vec3(0.0); w = 0.0; } acc += min(tx, vec3(24.0)) * w; ws += w;
      }
      acc /= max(ws, 1e-4);
      gl_FragColor = vec4(acc * color * mix(1.0, 0.72, rough), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

/* ---------- painted textures ---------- */
const pavers = () => canvasTex(1024, 1024, (g, w, h) => {
  g.fillStyle = "#16181c"; g.fillRect(0, 0, w, h);
  const rows = 8, cols = 4;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const off = r & 1 ? w / cols / 2 : 0, x = c * w / cols + off, y = r * h / rows;
    const l = 20 + Math.random() * 7; g.fillStyle = `rgb(${l},${l + 1},${l + 4})`;
    g.fillRect(x + 3, y + 3, w / cols - 6, h / rows - 6); if (off) g.fillRect(x - w + 3, y + 3, w / cols - 6, h / rows - 6);
  }
  for (let i = 0; i < 2600; i++) { const a = Math.random() * 0.05; g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
}, { repeat: [6, 2.2] });

// hash noise for painted textures
const rnd = (seed) => { let t = seed >>> 0; return () => { t += 0x6d2b79f5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; };

const asphalt = () => canvasTex(1024, 1024, (g, w, h) => {
  const R = rnd(7);
  g.fillStyle = "#2b2d32"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { const x = R() * w, y = R() * h, r = 60 + R() * 220, gr = g.createRadialGradient(x, y, 0, x, y, r), d = R() < 0.5; gr.addColorStop(0, d ? "rgba(0,0,0,.22)" : "rgba(255,255,255,.035)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 90000; i++) { const l = 26 + R() * 80 | 0, a = 0.25 + R() * 0.6; g.fillStyle = `rgba(${l},${l + 2},${l + 5},${a})`; const s = R() < 0.85 ? 1.2 : 2.4; g.fillRect(R() * w, R() * h, s, s); }
  g.strokeStyle = "rgba(0,0,0,.55)"; g.lineWidth = 1.2;
  for (let c = 0; c < 9; c++) { let x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 40; k++) { x += (R() - 0.5) * 22; y += (R() - 0.5) * 22; g.lineTo(x, y); } g.stroke(); }
  g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(0, h * 0.5 - 2, w, 3);                 // old resurfacing seam
}, { repeat: [10, 6] });

// grey alpha map: light = dry (hides the mirror), dark = puddle (lets it through)
const puddles = (seed, { dry, n, rMin, rMax, tracks, band }) => canvasTex(512, 512, (g, w, h) => {
  const R = rnd(seed);
  g.fillStyle = `rgb(${dry},${dry},${dry})`; g.fillRect(0, 0, w, h);
  if (tracks) [0.43, 0.47, 0.53, 0.57].forEach((x) => { const gr = g.createLinearGradient(w * x - 10, 0, w * x + 10, 0); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.5, "rgba(150,150,150,.55)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(w * x - 10, 0, 20, h); });
  if (band) { const [a, b, v] = band, top = a < 0.5, gr = g.createLinearGradient(0, h * a, 0, h * b); gr.addColorStop(top ? 0 : 1, `rgba(${v},${v},${v},.9)`); gr.addColorStop(top ? 1 : 0, `rgba(${v},${v},${v},0)`); g.fillStyle = gr; g.fillRect(0, h * a, w, h * (b - a)); }
  for (let i = 0; i < n; i++) {
    const x = R() * w, y = R() * h, r = rMin + R() * (rMax - rMin);
    for (let k = 0; k < 5; k++) { const ox = x + (R() - 0.5) * r * 1.4, oy = y + (R() - 0.5) * r * 0.8, rr = r * (0.45 + R() * 0.6), gr = g.createRadialGradient(ox, oy, rr * 0.55, ox, oy, rr); gr.addColorStop(0, "rgba(96,96,96,1)"); gr.addColorStop(1, "rgba(96,96,96,0)"); g.fillStyle = gr; g.beginPath(); g.ellipse(ox, oy, rr * 1.3, rr, R() * 3, 0, 7); g.fill(); }
  }
}, { srgb: false });

const laneTex = () => canvasTex(64, 512, (g, w, h) => {
  const R = rnd(5); g.fillStyle = "#d9dadc"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(30,32,36,${0.25 + R() * 0.6})`; g.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 3); }
}, { repeat: [1, 1] });
const dashTex = (n) => { const t = canvasTex(8, 64, (g, w, h) => { g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.fillRect(0, 0, w, h * 0.45); }, { srgb: false }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, n); return t; };
const manholeTex = () => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = "#2a2b2f"; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
  g.strokeStyle = "#45474d"; g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.stroke();
  g.lineWidth = 4; for (let r = 30; r < 110; r += 20) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); }
  for (let a = 0; a < 16; a++) { g.save(); g.translate(128, 128); g.rotate(a * Math.PI / 8); g.fillStyle = "#3e4045"; g.fillRect(-2, 20, 4, 96); g.restore(); }
});

const skylineTex = () => canvasTex(4096, 256, (g, w, h) => {
  const R = rnd(21); g.clearRect(0, 0, w, h);
  for (let layer = 0; layer < 2; layer++) {
    let x = 0; const base = layer ? 0.55 : 0.3, col = layer ? "#07080c" : "#0b0d13";
    while (x < w) {
      const bw = 30 + R() * 110, bh = h * (base + R() * (layer ? 0.45 : 0.6)); g.fillStyle = col; g.fillRect(x, h - bh, bw, bh);
      if (R() < 0.25) g.fillRect(x + bw * 0.4, h - bh - 18, 3, 18);                       // antenna
      for (let yy = h - bh + 8; yy < h - 6; yy += 9) for (let xx = x + 5; xx < x + bw - 5; xx += 8) if (R() < (layer ? 0.1 : 0.07)) { g.fillStyle = R() < 0.7 ? "rgba(255,196,128,.85)" : "rgba(190,215,255,.75)"; g.fillRect(xx, yy, 3, 4); g.fillStyle = col; }
      x += bw + R() * 14;
    }
  }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(255,40,50,.9)"; g.fillRect(R() * w, h * (0.15 + R() * 0.3), 3, 3); }     // aircraft lights
});
const facadeTex = (lit) => canvasTex(512, 1024, (g, w, h) => {
  // office floors: concrete slab bands, glass with mullions; `lit` paints only the occupied bays
  const R = rnd(33); g.fillStyle = lit ? "#000" : "#121419"; g.fillRect(0, 0, w, h);
  const floors = 14, fh = h / floors, bay = 32;
  for (let f = 0; f < floors; f++) {
    const y = f * fh + fh * 0.2, hh = fh * 0.66;
    for (let x = 0; x < w; x += bay) {
      if (!lit) { const l = 20 + R() * 10 | 0; g.fillStyle = `rgb(${l},${l + 3},${l + 9})`; g.fillRect(x + 2, y, bay - 2, hh); g.fillStyle = "rgba(255,255,255,.05)"; g.fillRect(x + 2, y, bay - 2, 2); continue; }
      const on = R() < (f > 10 ? 0.08 : 0.16);
      if (!on) continue;
      const warm = R() < 0.7, a = 0.45 + R() * 0.4;
      const gr = g.createLinearGradient(0, y, 0, y + hh);
      gr.addColorStop(0, warm ? `rgba(255,214,160,${a})` : `rgba(200,220,255,${a})`); gr.addColorStop(1, warm ? `rgba(160,110,60,${a * 0.6})` : `rgba(90,110,150,${a * 0.6})`);
      g.fillStyle = gr; const span = 1 + (R() * 3 | 0); g.fillRect(x + 2, y, bay * span - 2, hh); x += bay * (span - 1);
      if (R() < 0.4) { g.fillStyle = "rgba(0,0,0,.35)"; for (let k = 0; k < 6; k++) g.fillRect(x + 2, y + k * hh / 6, bay - 2, 1.5); }   // blinds
    }
  }
}, { repeat: [1, 1] });
const clockTex = () => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = "#f2f2f2"; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = "#111"; g.stroke();
  for (let i = 0; i < 12; i++) { g.save(); g.translate(128, 128); g.rotate(i * Math.PI / 6); g.fillStyle = i % 3 ? "#333" : "#c71024"; g.fillRect(-3, -112, 6, i % 3 ? 14 : 22); g.restore(); }
  g.strokeStyle = "#111"; g.lineCap = "round"; g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 52 * Math.cos(-1.1), 128 + 52 * Math.sin(-1.1)); g.stroke();
  g.lineWidth = 6; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 88 * Math.cos(0.6), 128 + 88 * Math.sin(0.6)); g.stroke();
});

const finGlow = () => canvasTex(256, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, "#3a2414"); gr.addColorStop(0.08, "#c98a52"); gr.addColorStop(0.44, "#f4c58e"); gr.addColorStop(0.47, "#0d0907"); gr.addColorStop(0.53, "#0d0907");
  gr.addColorStop(0.56, "#ffd3a0"); gr.addColorStop(0.95, "#e9a064"); gr.addColorStop(1, "#2a1a10");
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});

const vitrineWall = () => canvasTex(2048, 640, (g, w, h) => {
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#8d9096"); bg.addColorStop(0.55, "#c9cbd0"); bg.addColorStop(1, "#7c7f85");
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const n = 9;
  for (let i = 0; i < n; i++) {                                                             // downlight scallops on the wall
    const x = (i + 0.5) * w / n, gr = g.createRadialGradient(x, -h * 0.05, 4, x, h * 0.18, h * 0.85);
    gr.addColorStop(0, "rgba(255,250,240,.95)"); gr.addColorStop(0.35, "rgba(255,248,236,.45)"); gr.addColorStop(1, "rgba(255,248,236,0)");
    g.fillStyle = gr; g.fillRect(x - w / n, 0, 2 * w / n, h);
  }
  const fl = g.createLinearGradient(0, h * 0.86, 0, h); fl.addColorStop(0, "rgba(0,0,0,.0)"); fl.addColorStop(1, "rgba(0,0,0,.45)"); g.fillStyle = fl; g.fillRect(0, h * 0.86, w, h * 0.14);
  const R = rnd(4); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${R() * 0.05})`; g.fillRect(R() * w, R() * h, 2, 2); }
});

const monitorTex = () => canvasTex(640, 400, (g, w, h) => {
  g.fillStyle = "#06080d"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#0e1420"; g.fillRect(0, 0, w, 34); g.fillStyle = "#c71024"; g.fillRect(16, 12, 60, 10);
  g.strokeStyle = "rgba(160,200,255,.18)"; g.lineWidth = 1;
  for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 34); g.lineTo(x, h); g.stroke(); }
  for (let y = 34; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.strokeStyle = "#e8f1ff"; g.lineWidth = 2.5; g.lineJoin = "round";
  // side profile, cut into panels
  g.beginPath(); g.moveTo(70, 300); g.bezierCurveTo(90, 250, 150, 240, 230, 230); g.bezierCurveTo(290, 170, 380, 160, 440, 200); g.bezierCurveTo(500, 215, 560, 230, 575, 275); g.lineTo(575, 300); g.closePath(); g.stroke();
  [[230, 230, 250, 300], [330, 178, 335, 300], [440, 200, 445, 300]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); });
  g.strokeStyle = "#ff3a4f"; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(60, 312); g.lineTo(590, 312); g.stroke(); g.setLineDash([]);
  g.fillStyle = "rgba(232,241,255,.55)"; for (let i = 0; i < 6; i++) g.fillRect(30 + i * 100, 350, 70, 6);
});

const floorTex = (bay) => canvasTex(2048, 1610, (g, w, h) => {
  const X = (x) => ((x + G.IW / 2) / G.IW) * w, Z = (z) => ((z - (G.ZF - G.ID)) / G.ID) * h, M = w / G.IW;
  g.fillStyle = "#4b4d52"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.035})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  // flush turntable under the car: darker disc, fine ring lines and index ticks
  const cx0 = X(0), cz0 = Z(0), r = 3.2 * M;
  const dg = g.createRadialGradient(cx0, cz0, r * 0.2, cx0, cz0, r); dg.addColorStop(0, "#3c3e43"); dg.addColorStop(1, "#33353a");
  g.fillStyle = dg; g.beginPath(); g.arc(cx0, cz0, r, 0, 7); g.fill();
  g.strokeStyle = "rgba(230,232,236,.55)"; g.lineWidth = 0.025 * M; g.beginPath(); g.arc(cx0, cz0, r, 0, 7); g.stroke();
  g.strokeStyle = "rgba(230,232,236,.18)"; g.lineWidth = 0.012 * M; g.beginPath(); g.arc(cx0, cz0, r - 0.18 * M, 0, 7); g.stroke();
  for (let k = 0; k < 72; k++) { const a2 = (k / 72) * Math.PI * 2, l = k % 6 ? 0.08 : 0.16; g.beginPath(); g.moveTo(cx0 + Math.cos(a2) * (r - 0.02 * M), cz0 + Math.sin(a2) * (r - 0.02 * M)); g.lineTo(cx0 + Math.cos(a2) * (r - l * M), cz0 + Math.sin(a2) * (r - l * M)); g.stroke(); }
  g.fillStyle = "#b5121f"; g.fillRect(cx0 - 0.5 * M, Z(-3.2) - 0.32 * M, 1.0 * M, 0.06 * M);
  // linear drain by the door
  g.fillStyle = "#1c1d20"; g.fillRect(X(-G.IW / 2 + 0.4), Z(G.ZF - 0.7), (G.IW - 0.8) * M, 0.16 * M);
  g.fillStyle = "#6c6f75"; for (let x = -G.IW / 2 + 0.45; x < G.IW / 2 - 0.4; x += 0.06) g.fillRect(X(x), Z(G.ZF - 0.69), 0.02 * M, 0.14 * M);
  // soft wall-edge darkening
  const v = g.createRadialGradient(w / 2, h * 0.55, h * 0.2, w / 2, h * 0.55, h * 0.85); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.35)"); g.fillStyle = v; g.fillRect(0, 0, w, h);
});

/* ---------- light volume for street lamps ---------- */
function beam(color, r, hgt, k) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uC: { value: new THREE.Color(color) }, uH: { value: hgt }, uK: { value: k } },
    vertexShader: "varying float vY; varying vec3 vN, vV; uniform float uH; void main(){ vY = position.y / uH + 0.5; vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "varying float vY; varying vec3 vN, vV; uniform vec3 uC; uniform float uK; void main(){ float f = pow(abs(dot(vN, vV)), 2.0); gl_FragColor = vec4(uC * pow(vY, 1.6) * f * uK, 1.0); }",
  });
  return new THREE.Mesh(new THREE.ConeGeometry(r, hgt, 32, 1, true), m);
}

/* =========================================================
   build(scene, renderer, { small }) → { update(dt,t), parts }
   ========================================================= */
export function buildGarage(scene, renderer, { small }) {
  const { IW, ID, IH, ZF, DW, DH, H, W } = G;
  const night = nightEnv(renderer);
  const B = batcher(scene);
  const ZB = ZF - ID;                                                     // back wall z
  const FZ = ZF + 0.3;                                                    // facade outer face

  /* ---- materials ---- */
  const M = {
    concrete: new THREE.MeshStandardMaterial({ color: 0x2b2c30, roughness: 0.82 }),
    clad: new THREE.MeshStandardMaterial({ color: 0x0b0c0f, roughness: 0.36, metalness: 0.65 }),
    fin: new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.3, metalness: 0.8 }),
    frame: new THREE.MeshStandardMaterial({ color: 0x202226, roughness: 0.28, metalness: 0.95 }),
    alu: new THREE.MeshStandardMaterial({ color: 0x9a9da3, roughness: 0.3, metalness: 1 }),
    wallIn: new THREE.MeshStandardMaterial({ color: 0x232428, roughness: 0.78 }),
    slat: new THREE.MeshStandardMaterial({ color: 0x0f1013, roughness: 0.42, metalness: 0.35 }),
    ceil: new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: 0.9 }),
    gloss: new THREE.MeshPhysicalMaterial({ color: 0x0a0a0c, roughness: 0.2, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }),
    white: new THREE.MeshStandardMaterial({ color: 0xd9dade, roughness: 0.5 }),
    red: new THREE.MeshPhysicalMaterial({ color: 0x9e0f1b, roughness: 0.32, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }),
    led: glow(0xffffff, 3), ledSoft: glow(0xffffff, 1.6), neon: glow(0xff2238, 3.2), warm: glow(0xffc58a, 2.6), down: glow(0xfff1de, 5),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0b1018, roughness: 0.04, metalness: 0.4, transparent: true, opacity: 0.32, envMapIntensity: 1.8, depthWrite: false }),
  };

  // outside surfaces reflect the night street, not the bright bay
  const ext = { concrete: M.concrete.clone(), clad: M.clad.clone(), frame: M.frame.clone(), glass: M.glass.clone() };
  Object.values(ext).forEach((m) => { m.envMap = night; });
  M.fin.envMap = night;

  /* =======================  OUTSIDE  ======================= */
  const wingL = -(DW / 2 + 0.25), wingR = DW / 2 + 0.25;
  // facade wall with the door cut out
  B.box(W / 2 + wingL, H, 0.3, (-W / 2 + wingL) / 2, H / 2, ZF + 0.15, ext.clad);
  B.box(W / 2 - wingR, H, 0.3, (W / 2 + wingR) / 2, H / 2, ZF + 0.15, ext.clad);
  B.box(wingR - wingL, H - DH, 0.3, 0, DH + (H - DH) / 2, ZF + 0.15, ext.clad);
  B.box(W + 0.4, 0.35, ID + 0.6, 0, H + 0.17, ZF - ID / 2, ext.clad);       // roof slab
  B.box(0.3, H, ID, -W / 2, H / 2, ZF - ID / 2, ext.clad); B.box(0.3, H, ID, W / 2, H / 2, ZF - ID / 2, ext.clad);
  B.box(W + 0.4, 0.06, 0.08, 0, H - 0.18, FZ + 0.06, M.ledSoft);           // roofline LED
  B.box(W + 0.5, 0.22, 0.5, 0, H + 0.08, FZ + 0.1, M.frame);              // parapet cap
  // stone plinth on both wings
  [[-W / 2, wingL - 0.4], [wingR + 0.4, W / 2]].forEach(([a, b]) => B.box(b - a, 0.45, 0.6, (a + b) / 2, 0.225, FZ + 0.15, ext.concrete));

  // glass showroom on the left wing: the film library glowing behind
  const sx0 = -15.2, sx1 = wingL - 1.2, sy0 = 0.45, sy1 = 3.7, sw = sx1 - sx0, sh = sy1 - sy0;
  // a real vitrine: glass box standing 0.9 m proud of the facade, film rolls on a plinth under downlights
  const VD = 0.9, gz = FZ + VD, cxv = (sx0 + sx1) / 2, cyv = (sy0 + sy1) / 2;
  const lib = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: vitrineWall(), color: new THREE.Color(0xffffff).multiplyScalar(0.5) }));
  lib.position.set(cxv, cyv, FZ + 0.02); scene.add(lib);
  const vIn = new THREE.MeshStandardMaterial({ color: 0x2a2c31, roughness: 0.55, metalness: 0.2 });
  B.box(sw, 0.06, VD, cxv, sy1 - 0.03, FZ + VD / 2, vIn);                                    // ceiling of the box
  B.box(sw, 0.3, VD - 0.08, cxv, sy0 + 0.15, FZ + VD / 2, M.gloss);                          // gloss black plinth
  B.box(0.05, sh, VD, sx0 + 0.025, cyv, FZ + VD / 2, vIn); B.box(0.05, sh, VD, sx1 - 0.025, cyv, FZ + VD / 2, vIn);
  for (let k = 0; k < 9; k++) B.add(new THREE.CircleGeometry(0.05, 16), M.down, sx0 + (k + 0.5) * sw / 9, sy1 - 0.065, FZ + 0.35, Math.PI / 2);
  // film library racks: rolls lie on wall brackets, four rows deep, like the real showroom
  const rollGeo = new THREE.CylinderGeometry(0.085, 0.085, 1.52, 32, 1).rotateZ(Math.PI / 2), capGeo = new THREE.CylinderGeometry(0.042, 0.042, 1.56, 16).rotateZ(Math.PI / 2);
  const LIB = [0xb3121c, 0x3a1f5c, 0x6b6e72, 0x123a7a, 0x7b3f9a, 0x0f5a3a, 0xb89b6a, 0xe0561b, 0xe8b10f, 0x63c9c0, 0x141518, 0xc7c9cc, 0x8a1020, 0x1f2e4a];
  const libMats = LIB.map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.2, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.25 }));
  const cols = 6, pitch = (sw - 0.5) / cols, rows = [1.22, 1.8, 2.38, 2.96];
  for (let c = 0; c <= cols; c++) B.box(0.035, 2.3, 0.06, sx0 + 0.25 + c * pitch - 0.0, 2.05, FZ + 0.16, M.alu);                        // upright rails
  rows.forEach((y, r) => { for (let c = 0; c < cols; c++) {
    const x = sx0 + 0.25 + (c + 0.5) * pitch, k = (r * cols + c * 5) % LIB.length;
    B.add(rollGeo, libMats[k], x, y, FZ + 0.3); B.add(capGeo, M.white, x, y, FZ + 0.3);
    B.box(0.03, 0.03, 0.22, x - 0.79, y - 0.09, FZ + 0.25, M.alu); B.box(0.03, 0.03, 0.22, x + 0.79, y - 0.09, FZ + 0.25, M.alu);   // brackets
  } });
  if (!small) { const vl = new THREE.PointLight(0xfff4e6, 5, 5, 1.6); vl.position.set(cxv - sw * 0.25, sy1 - 0.3, FZ + 0.5); scene.add(vl); const vl2 = vl.clone(); vl2.position.x = cxv + sw * 0.25; scene.add(vl2); }
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), ext.glass); gl.position.set(cxv, cyv, gz); gl.renderOrder = 3; scene.add(gl);
  [sx0, sx1].forEach((x) => { const sg = new THREE.Mesh(new THREE.PlaneGeometry(VD, sh), ext.glass); sg.rotation.y = Math.PI / 2; sg.position.set(x, cyv, FZ + VD / 2); sg.renderOrder = 3; scene.add(sg); });
  for (let x = sx0; x <= sx1 + 0.01; x += sw / 4) B.box(0.06, sh + 0.1, 0.1, x, cyv, gz, M.frame);
  B.box(sw + 0.1, 0.09, VD + 0.1, cxv, sy1 + 0.02, FZ + VD / 2, M.frame); B.box(sw + 0.1, 0.09, 0.12, cxv, sy0, gz, M.frame);

  // vertical aluminium fins over a warm lit interior (both wings, upper floor on the left)
  const fin = new THREE.BoxGeometry(0.07, 1, 0.34), fins = [];
  const finRun = (a, b, y0, y1) => {
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(b - a, y1 - y0), new THREE.MeshBasicMaterial({ map: finGlow(), color: new THREE.Color(0xffffff).multiplyScalar(1.15) }));
    gp.position.set((a + b) / 2, (y0 + y1) / 2, FZ + 0.01); scene.add(gp);
    for (let x = a + 0.12; x < b; x += 0.36) fins.push([x, (y0 + y1) / 2, y1 - y0]);
  };
  finRun(wingR + 0.9, W / 2 - 0.5, 0.45, H - 0.45);
  finRun(-W / 2 + 0.5, wingL - 0.9, sy1 + 0.35, H - 0.45);
  finRun(-W / 2 + 0.5, sx0 - 0.3, 0.45, sy1 + 0.35);
  fins.forEach(([x, y, hh]) => { const g = fin.clone(); g.scale(1, hh, 1); B.add(g, M.fin, x, y, FZ + 0.19); });

  // door portal: deep metal reveal, red LED channel, steel sill
  const pd = 0.8, pt = 0.24;
  B.box(pt, DH + pt, pd, -DW / 2 - pt / 2, (DH + pt) / 2, FZ + pd / 2 - 0.1, M.frame);
  B.box(pt, DH + pt, pd, DW / 2 + pt / 2, (DH + pt) / 2, FZ + pd / 2 - 0.1, M.frame);
  B.box(DW + pt * 2, pt, pd, 0, DH + pt / 2, FZ + pd / 2 - 0.1, M.frame);
  B.box(0.035, DH, 0.035, -DW / 2 + 0.02, DH / 2, FZ + pd - 0.14, M.neon); B.box(0.035, DH, 0.035, DW / 2 - 0.02, DH / 2, FZ + pd - 0.14, M.neon);
  B.box(DW, 0.035, 0.035, 0, DH - 0.02, FZ + pd - 0.14, M.neon);
  B.box(DW, 0.02, 0.5, 0, 0.01, FZ + 0.2, M.alu);

  // cantilever canopy with downlights and an edge line
  const cw = DW + 3.6, cz0 = FZ, cz1 = FZ + 2.8, cy = DH + 0.95;
  B.box(cw, 0.2, cz1 - cz0, 0, cy, (cz0 + cz1) / 2, ext.clad);
  B.box(cw, 0.04, 0.05, 0, cy - 0.1, cz1 + 0.01, M.led);
  const disc = new THREE.CircleGeometry(0.075, 20);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) B.add(disc, M.down, -cw / 2 + 0.6 + i * (cw - 1.2) / 6, cy - 0.101, cz0 + 0.9 + j * 1.2, Math.PI / 2);
  // backlit wordmark above the canopy, red rule under it
  const logoTex = new THREE.TextureLoader().load("../img/logo-word-dark.png"); logoTex.colorSpace = THREE.SRGBColorSpace; logoTex.anisotropy = 8;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 3.9 * 124 / 923), new THREE.MeshBasicMaterial({ map: logoTex, transparent: true, color: new THREE.Color(0xffffff).multiplyScalar(2.2), depthWrite: false }));
  sign.position.set(0, cy + 1.05, FZ + 0.03); scene.add(sign);
  B.box(1.4, 0.03, 0.03, 0, cy + 0.62, FZ + 0.03, M.neon);

  /* ---- forecourt, road, street ----
     One mirror runs under the street and the workshop. The surfaces on top are
     painted veils: dry stone and asphalt hide it, puddles and tyre tracks let it through. */
  const GZ0 = ZB - 0.1, GZ1 = FZ + 54;
  const ground = new Reflector(new THREE.PlaneGeometry(W + 10, GZ1 - GZ0), { textureWidth: small ? 512 : 1024, textureHeight: small ? 512 : 1024, color: 0x7a7c82, shader: WetShader });
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, (GZ0 + GZ1) / 2); scene.add(ground);
  const far = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({ color: 0x0b0c0f, roughness: 0.85, envMap: night, envMapIntensity: 0.3 })); far.rotation.x = -Math.PI / 2; far.position.y = -0.35; scene.add(far);
  const wetVeil = (map, alphaMap, rough, extra = {}) => new THREE.MeshStandardMaterial({ map, alphaMap, transparent: true, roughness: rough, metalness: 0, envMap: night, envMapIntensity: 0.25, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, ...extra });
  const court = new THREE.Mesh(new THREE.PlaneGeometry(W, 12), wetVeil(pavers(), puddles(3, { dry: 251, n: 9, rMin: 18, rMax: 46, band: [0.96, 1, 120] }), 0.62));
  court.rotation.x = -Math.PI / 2; court.position.set(0, 0.01, FZ + 6); court.renderOrder = 1; scene.add(court);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(W + 10, GZ1 - FZ - 12.3), wetVeil(asphalt(), puddles(11, { dry: 250, n: 26, rMin: 10, rMax: 34, tracks: true, band: [0, 0.06, 96] }), 0.72));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, (FZ + 12.3 + GZ1) / 2); road.renderOrder = 1; scene.add(road);
  // granite kerb with a gutter and drain grates
  const granite = new THREE.MeshStandardMaterial({ color: 0x55575c, roughness: 0.7, envMap: night, envMapIntensity: 0.3 });
  B.box(W, 0.13, 0.28, 0, 0.065, FZ + 12.14, granite);
  B.box(W, 0.012, 0.32, 0, 0.004, FZ + 12.46, new THREE.MeshStandardMaterial({ color: 0x232428, roughness: 0.4, envMap: night, envMapIntensity: 0.4 }));
  const grateMat = new THREE.MeshStandardMaterial({ color: 0x1a1b1e, roughness: 0.35, metalness: 0.8, envMap: night });
  [-11, -2.4, 7.5].forEach((x) => { B.box(0.9, 0.014, 0.3, x, 0.008, FZ + 12.46, grateMat); for (let k = 0; k < 8; k++) B.box(0.03, 0.016, 0.28, x - 0.4 + k * 0.11, 0.01, FZ + 12.46, M.ceil); });
  // manhole cover and cat's-eye studs
  const man = new THREE.Mesh(new THREE.CircleGeometry(0.42, 40), new THREE.MeshStandardMaterial({ map: manholeTex(), roughness: 0.45, metalness: 0.7, envMap: night }));
  man.rotation.x = -Math.PI / 2; man.position.set(1.6, 0.018, FZ + 19.5); scene.add(man);
  const stud = new THREE.BoxGeometry(0.1, 0.02, 0.06), studMat = glow(0xffd7a0, 1.1);
  for (let z = FZ + 15; z < FZ + 50; z += 6.4) B.add(stud, studMat, -3.6, 0.011, z + 1.6);
  // worn lane paint
  const paint = laneTex();
  const lanes = (x, z0, z1, dash) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.13, z1 - z0), new THREE.MeshStandardMaterial({ map: paint, transparent: true, roughness: 0.55, envMap: night, envMapIntensity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 })); m.material.map = paint.clone(); m.material.map.repeat.set(1, (z1 - z0) / (dash ? 3.2 : 1.2)); m.material.map.needsUpdate = true; if (dash) m.material.alphaMap = dashTex((z1 - z0) / 3.2); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.016, (z0 + z1) / 2); m.renderOrder = 2; scene.add(m); };
  lanes(-3.6, FZ + 14, FZ + 52, true); lanes(4.2, FZ + 14, FZ + 52, false); lanes(-11.4, FZ + 14, FZ + 52, false);
  B.box(DW + 1.8, 0.006, 0.14, 0, 0.004, FZ + 0.85, grateMat);              // trench drain by the door
  const pools = [];
  const pool = (x, z, r, col, k, stretch = 1) => pools.push([x, z, r, col, k, stretch]);
  // bollards along the drive
  const bol = new THREE.CylinderGeometry(0.08, 0.08, 0.85, 16), bolCap = new THREE.CylinderGeometry(0.081, 0.081, 0.05, 16);
  [[-1, 1]].flat().forEach((sgn) => [FZ + 3.4, FZ + 6.6, FZ + 9.8].forEach((z) => { const x = sgn * (DW / 2 + 1.6); B.add(bol, ext.frame, x, 0.425, z); B.add(bolCap, M.warm, x, 0.78, z); pool(x, z + 0.2, 1.1, 0xffb070, 0.35, 1.2); }));
  // canopy wash on the ground
  pool(0, FZ + 1.6, 3.4, 0xfff0dc, 0.28, 0.55);
  // street lamps with light volumes
  const lamps = [[-10.5, FZ + 15], [8.5, FZ + 26], [-8, FZ + 36]];
  const haloTex = radialTex([[0, "rgba(255,255,255,.9)"], [0.08, "rgba(255,255,255,.55)"], [0.3, "rgba(255,255,255,.12)"], [1, "rgba(255,255,255,0)"]]);
  const beams = [];
  lamps.forEach(([x, z], i) => {
    const s = x < 0 ? 1 : -1;
    B.box(0.14, 7, 0.14, x, 3.5, z, ext.frame); B.box(1.8, 0.1, 0.22, x + s * 0.8, 7, z, ext.frame);
    B.box(0.7, 0.05, 0.24, x + s * 1.45, 6.93, z, M.warm);
    const bm = beam(0xffb977, 2.4, 6.9, 0.18); bm.position.set(x + s * 1.45, 3.47, z); scene.add(bm); beams.push(bm);
    if (!small || i === 0) { const l = new THREE.PointLight(0xffb070, 34, 16, 1.6); l.position.set(x + s * 1.45, 6.4, z); scene.add(l); }
    pool(x + s * 1.45, z, 3.6, 0xffb070, 0.32, 1);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: new THREE.Color(0xffb46e).multiplyScalar(0.9), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    halo.scale.set(3.4, 3.4, 1); halo.position.set(x + s * 1.45, 6.75, z); halo.renderOrder = 6; scene.add(halo);
  });
  const poolTex = radialTex([[0, "rgba(255,255,255,1)"], [0.35, "rgba(255,255,255,.35)"], [1, "rgba(255,255,255,0)"]]);
  pools.forEach(([x, z, r, col, k, st]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2 * st), new THREE.MeshBasicMaterial({ map: poolTex, color: new THREE.Color(col).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.012, z); m.renderOrder = 2; scene.add(m);
  });

  // night sky: drifting clouds lit from below by the city, stars in the gaps
  const skyU = { uT: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(70, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: `uniform float uT; varying vec3 vP;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return v; }
      void main(){
        vec3 d = normalize(vP); float h = d.y;
        vec3 c = mix(vec3(0.17, 0.075, 0.06), vec3(0.04, 0.045, 0.078), smoothstep(-0.02, 0.2, h));
        c = mix(vec3(0.012, 0.012, 0.016), c, smoothstep(-0.05, 0.0, h));
        c = mix(c, vec3(0.008, 0.011, 0.024), smoothstep(0.2, 0.75, h));
        vec2 uv = d.xz / max(h + 0.14, 0.06) * 0.85 + vec2(uT * 0.005, uT * 0.0018);
        float cl = smoothstep(0.42, 0.86, fbm(uv * 1.35));
        float edge = smoothstep(0.42, 0.62, fbm(uv * 1.35 + 0.35)) - cl;
        vec3 cc = mix(vec3(0.24, 0.11, 0.085), vec3(0.075, 0.075, 0.1), smoothstep(0.02, 0.55, h));
        float m = cl * smoothstep(-0.03, 0.12, h);
        c = mix(c, cc, m * 0.9) + vec3(0.35, 0.14, 0.1) * max(edge, 0.) * 0.06 * smoothstep(0., 0.3, h);
        vec2 sg = floor(d.xz / (h + 0.25) * 260.); float st = step(0.9982, hash(sg)) * (1. - m) * smoothstep(0.22, 0.6, h);
        c += st * (0.35 + 0.35 * sin(uT * 2. + hash(sg + 3.) * 30.));
        gl_FragColor = vec4(c, 1.);
      }` }));
  sky.renderOrder = -2; scene.add(sky);
  // distant skyline ring and neighbouring blocks with lit windows
  const skyline = new THREE.Mesh(new THREE.CylinderGeometry(60, 60, 16, 96, 1, true), new THREE.MeshBasicMaterial({ map: skylineTex(), transparent: true, side: THREE.BackSide, fog: false, depthWrite: false, color: new THREE.Color(0xffffff).multiplyScalar(0.9) }));
  skyline.position.set(0, 7.2, 0); skyline.renderOrder = -1; scene.add(skyline);
  const facBase = facadeTex(false), facLit = facadeTex(true);
  const block = (x, z, w, h, d) => {
    const rep2 = (t) => { const c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(w / 14, h / 28); return c; };
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: rep2(facBase), roughness: 0.42, metalness: 0.55, emissive: 0xffffff, emissiveMap: rep2(facLit), emissiveIntensity: 0.9, envMap: night, envMapIntensity: 0.9 }));
    m.position.set(x, h / 2, z); scene.add(m);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.5, d + 0.3), new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 0.7 })); cap.position.set(x, h + 0.25, z); scene.add(cap);
    const red = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), glow(0xff2a2a, 3)); red.position.set(x + w * 0.3, h + 0.7, z); scene.add(red);
  };
  block(-W / 2 - 8, ZF - 34, 16, 24, 12); block(W / 2 + 9, ZF - 38, 18, 30, 14);
  // hedge planters along the forecourt, shaped trees beside the lamps
  const planter = new THREE.MeshStandardMaterial({ color: 0x1c1d21, roughness: 0.6, metalness: 0.3, envMap: night });
  const hedge = new THREE.MeshStandardMaterial({ color: 0x0f1a12, roughness: 0.95 });
  const trunk = new THREE.CylinderGeometry(0.07, 0.1, 2.6, 8), crown = new THREE.IcosahedronGeometry(1.15, 2);
  [[-13, FZ + 18], [13.5, FZ + 20], [-14, FZ + 31], [14, FZ + 34]].forEach(([x, z]) => { B.add(trunk, M.frame, x, 1.3, z); B.add(crown, hedge, x, 3.2, z); });

  // rain: instanced streaks, falling and drifting
  const RN = small ? 900 : 2600;
  const rainGeo = new THREE.InstancedBufferGeometry(); rainGeo.copy(new THREE.PlaneGeometry(1, 1)); rainGeo.instanceCount = RN;
  const seeds = new Float32Array(RN * 4);
  for (let i = 0; i < RN; i++) { seeds[i * 4] = THREE.MathUtils.randFloatSpread(34); seeds[i * 4 + 1] = FZ + 0.9 + Math.random() * 36; seeds[i * 4 + 2] = 8 + Math.random() * 4; seeds[i * 4 + 3] = Math.random(); }
  rainGeo.setAttribute("aS", new THREE.InstancedBufferAttribute(seeds, 4));
  const rainU = { uT: { value: 0 } };
  const rain = new THREE.Mesh(rainGeo, new THREE.ShaderMaterial({ uniforms: rainU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aS; uniform float uT; varying vec2 vQ; varying float vF;
      void main(){
        float H = 11.0, y = mod(aS.w * H - uT * aS.z, H);
        vec3 c = vec3(aS.x + (H - y) * 0.07, y, aS.y);
        vec4 mv = viewMatrix * vec4(c, 1.0);
        vec3 dir = normalize((viewMatrix * vec4(0.07, -1.0, 0.0, 0.0)).xyz);
        vec3 side = normalize(cross(dir, vec3(0.0, 0.0, 1.0)));
        float len = 0.2 + fract(aS.w * 37.0) * 0.22;
        mv.xyz += dir * position.y * len + side * position.x * 0.011;
        vQ = position.xy + 0.5; float d = -mv.z;
        vF = smoothstep(0.9, 3.0, d) * (1.0 - smoothstep(16.0, 34.0, d)) * (0.55 + 0.45 * fract(aS.w * 91.0));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying vec2 vQ; varying float vF;
      void main(){ vec2 q = clamp(vQ, 0.0, 1.0); float a = pow(q.y, 1.4) * (1.0 - smoothstep(0.86, 1.0, q.y)) * max(0.0, 1.0 - abs(q.x - 0.5) * 2.0); gl_FragColor = vec4(vec3(0.62, 0.68, 0.8) * max(a * vF, 0.0) * 0.42, 1.0); }` }));
  rain.frustumCulled = false; rain.renderOrder = 5; scene.add(rain);
  // splashes: small rings that open and fade where drops land
  const SN = small ? 70 : 220;
  const splash = new THREE.InstancedMesh(new THREE.RingGeometry(0.03, 0.038, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), SN);
  const spl = Array.from({ length: SN }, () => [THREE.MathUtils.randFloatSpread(22), FZ + 0.8 + Math.random() * 30, Math.random()]);
  splash.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(SN * 3), 3); splash.frustumCulled = false; splash.renderOrder = 3; scene.add(splash);

  /* =======================  INSIDE  ======================= */
  B.box(IW, IH, 0.3, 0, IH / 2, ZB - 0.15, M.wallIn);
  B.box(0.3, IH, ID, -IW / 2 - 0.15, IH / 2, ZF - ID / 2, M.wallIn); B.box(0.3, IH, ID, IW / 2 + 0.15, IH / 2, ZF - ID / 2, M.wallIn);
  B.box(IW, 0.2, ID, 0, IH + 0.1, ZF - ID / 2, M.ceil);
  // gloss black skirting with a floor cove LED
  B.box(IW, 0.22, 0.04, 0, 0.11, ZB + 0.02, M.gloss); B.box(0.04, 0.22, ID, -IW / 2 + 0.02, 0.11, ZF - ID / 2, M.gloss); B.box(0.04, 0.22, ID, IW / 2 - 0.02, 0.11, ZF - ID / 2, M.gloss);
  B.box(IW - 0.1, 0.015, 0.03, 0, 0.23, ZB + 0.05, M.ledSoft); B.box(0.03, 0.015, ID - 0.1, -IW / 2 + 0.05, 0.23, ZF - ID / 2, M.ledSoft); B.box(0.03, 0.015, ID - 0.1, IW / 2 - 0.05, 0.23, ZF - ID / 2, M.ledSoft);

  // side walls: black slats between vertical LED tubes
  const slat = new THREE.BoxGeometry(0.035, IH - 0.7, 0.05), tube = new THREE.BoxGeometry(0.05, IH - 1.1, 0.05);
  const tubesZ = [-6.2, -3.6, -1.0, 1.6];
  const slatRun = (x, za, zb, inward) => { for (let z = za; z < zb; z += 0.1) { if (tubesZ.some((t) => Math.abs(z - t) < 0.14)) continue; B.add(slat, M.slat, x + inward * 0.03, 0.35 + (IH - 0.7) / 2, z); } };
  slatRun(IW / 2, ZB + 0.2, ZF - 0.2, -1);
  slatRun(-IW / 2, -0.25, ZF - 0.2, 1);
  slatRun(-IW / 2, ZB + 0.2, -6.55, 1);
  tubesZ.forEach((z) => { B.add(tube, M.led, IW / 2 - 0.06, IH / 2, z); if (z > -0.3) B.add(tube, M.led, -IW / 2 + 0.06, IH / 2, z); });

  // left wall: backlit film-roll library, every Carlise colour on show
  const nz0 = -6.45, nz1 = -0.35, ny0 = 0.62, ny1 = 2.62;
  B.box(0.05, ny1 - ny0, nz1 - nz0, -IW / 2 + 0.05, (ny0 + ny1) / 2, (nz0 + nz1) / 2, glow(0xf2f4f8, 1.25));
  B.box(0.5, 0.08, nz1 - nz0 + 0.2, -IW / 2 + 0.25, ny0 - 0.04, (nz0 + nz1) / 2, M.frame); B.box(0.5, 0.08, nz1 - nz0 + 0.2, -IW / 2 + 0.25, ny1 + 0.04, (nz0 + nz1) / 2, M.frame);
  B.box(0.55, 0.42, nz1 - nz0 + 0.2, -IW / 2 + 0.28, 0.21 + 0.02, (nz0 + nz1) / 2, M.gloss);                   // low cabinet
  const rollG = new THREE.CylinderGeometry(0.085, 0.085, 1.52, 28), coreG = new THREE.CylinderGeometry(0.04, 0.04, 1.6, 12);
  const rollMats = ROLLS.map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.25, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.06 }));
  ROLLS.forEach((c, i) => { const z = nz0 + 0.32 + i * ((nz1 - nz0 - 0.64) / (ROLLS.length - 1)); B.add(rollG, rollMats[i], -IW / 2 + 0.3, (ny0 + ny1) / 2, z); B.add(coreG, M.white, -IW / 2 + 0.3, (ny0 + ny1) / 2, z); });

  // back wall: backlit wordmark, red rule, two vertical light blades
  const backLogo = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6 * 124 / 923), new THREE.MeshBasicMaterial({ map: logoTex, transparent: true, color: new THREE.Color(0xffffff).multiplyScalar(2.4), depthWrite: false }));
  backLogo.position.set(-0.6, 2.75, ZB + 0.02); scene.add(backLogo);
  B.box(2.2, 0.03, 0.03, -0.6, 2.15, ZB + 0.03, M.neon);
  B.box(0.06, IH - 1.1, 0.05, -3.6, IH / 2, ZB + 0.04, M.led); B.box(0.06, IH - 1.1, 0.05, 2.4, IH / 2, ZB + 0.04, M.led);
  // glass office in the back-right corner
  const ox0 = 4.3, oz1 = ZB + 1.9;
  B.box(IW / 2 - ox0, IH - 0.6, 0.04, (ox0 + IW / 2) / 2, (IH - 0.6) / 2, ZB + 0.06, new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.6 }));      // walnut back wall
  for (let k = 0; k < 3; k++) B.box(IW / 2 - ox0 - 0.4, 0.03, 0.3, (ox0 + IW / 2) / 2, 1.5 + k * 0.55, ZB + 0.2, M.frame);   // shelves
  B.box(IW / 2 - ox0 - 0.4, 0.012, 0.02, (ox0 + IW / 2) / 2, 3.3, ZB + 0.1, M.warm);
  B.add(new THREE.CylinderGeometry(0.16, 0.2, 0.12, 24), M.warm, 5.6, 2.3, ZB + 0.8); B.box(0.01, 1.6, 0.01, 5.6, 3.15, ZB + 0.8, M.frame);
  B.box(1.6, 0.05, 0.7, 5.6, 0.76, ZB + 0.8, M.white); B.box(0.05, 0.74, 0.64, 4.85, 0.37, ZB + 0.8, M.frame); B.box(0.05, 0.74, 0.64, 6.35, 0.37, ZB + 0.8, M.frame);
  B.box(0.5, 0.32, 0.03, 5.6, 1.0, ZB + 0.55, glow(0xbfd6ff, 1.3));                                               // screen on the desk
  const og1 = new THREE.Mesh(new THREE.PlaneGeometry(IW / 2 - ox0, IH - 0.6), M.glass); og1.position.set((ox0 + IW / 2) / 2, (IH - 0.6) / 2, oz1); og1.renderOrder = 3; scene.add(og1);
  const og2 = new THREE.Mesh(new THREE.PlaneGeometry(1.9, IH - 0.6), M.glass); og2.rotation.y = Math.PI / 2; og2.position.set(ox0, (IH - 0.6) / 2, ZB + 0.95); og2.renderOrder = 3; scene.add(og2);
  B.box(IW / 2 - ox0, 0.06, 0.08, (ox0 + IW / 2) / 2, IH - 0.6, oz1, M.frame); B.box(0.08, 0.06, 1.9, ox0, IH - 0.6, ZB + 0.95, M.frame);
  B.box(0.06, IH - 0.6, 0.08, ox0, (IH - 0.6) / 2, oz1, M.frame); B.box(0.04, IH - 0.6, 0.06, (ox0 + IW / 2) / 2, (IH - 0.6) / 2, oz1, M.frame);
  B.box(0.06, 0.6, 1.9, ox0, IH - 0.3, ZB + 0.95, M.wallIn);
  B.box(IW / 2 - ox0, 0.6, 0.06, (ox0 + IW / 2) / 2, IH - 0.3, oz1, M.wallIn);

  // right wall: plotter table, monitor, dispenser roll, tool trolley
  const tx = IW / 2 - 0.7;
  B.box(1.0, 0.07, 3.4, tx, 0.93, -2.6, M.white); B.box(1.02, 0.03, 3.42, tx, 0.885, -2.6, M.frame);
  [[-4.1], [-1.1]].forEach(([z]) => { B.box(0.06, 0.88, 0.06, tx - 0.42, 0.44, z, M.frame); B.box(0.06, 0.88, 0.06, tx + 0.42, 0.44, z, M.frame); });
  B.box(0.86, 0.004, 1.6, tx - 0.02, 0.968, -2.2, new THREE.MeshPhysicalMaterial({ color: 0xc8141f, roughness: 0.2, transparent: true, opacity: 0.85, clearcoat: 1 }));
  const disp = new THREE.CylinderGeometry(0.1, 0.1, 1.6, 28); B.add(disp, M.red, IW / 2 - 0.22, 1.75, -2.6, Math.PI / 2);
  B.box(0.12, 0.12, 0.08, IW / 2 - 0.15, 1.75, -3.45, M.frame); B.box(0.12, 0.12, 0.08, IW / 2 - 0.15, 1.75, -1.75, M.frame);
  const mon = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.6), new THREE.MeshBasicMaterial({ map: monitorTex(), color: new THREE.Color(0xffffff).multiplyScalar(1.5) }));
  mon.rotation.y = -Math.PI / 2; mon.position.set(IW / 2 - 0.13, 2.45, -4.3); scene.add(mon); B.box(0.05, 0.66, 1.01, IW / 2 - 0.1, 2.45, -4.3, M.gloss);
  // tool trolley
  const tz = 1.7; B.box(0.55, 0.86, 0.95, IW / 2 - 0.55, 0.5, tz, M.red); B.box(0.6, 0.04, 1.0, IW / 2 - 0.55, 0.95, tz, M.gloss);
  for (let k = 0; k < 4; k++) B.box(0.01, 0.012, 0.75, IW / 2 - 0.82, 0.25 + k * 0.18, tz, M.alu);
  [[-0.38], [0.38]].forEach(([dz]) => { B.box(0.06, 0.06, 0.06, IW / 2 - 0.75, 0.04, tz + dz, M.frame); B.box(0.06, 0.06, 0.06, IW / 2 - 0.35, 0.04, tz + dz, M.frame); });

  // inspection light stand by the nose
  const stand = (x, z, ry) => { B.box(0.04, 1.9, 0.04, x, 0.95, z, M.frame); B.add(new THREE.BoxGeometry(0.07, 1.25, 0.07), M.led, x, 1.55, z, 0, ry, 0.0); B.box(0.6, 0.02, 0.04, x, 0.03, z, M.frame, ry); B.box(0.04, 0.02, 0.6, x, 0.03, z, M.frame, ry); };
  stand(-3.3, -4.4, 0.6);

  // turntable LED ring, flush with the floor
  const ringLed = new THREE.Mesh(new THREE.RingGeometry(3.21, 3.24, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(1.7), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 }));
  ringLed.rotation.x = -Math.PI / 2; ringLed.position.set(0, 0.012, 0); ringLed.renderOrder = 3; scene.add(ringLed);
  // wall panel joints on the back and front walls
  const joint = M.ceil;
  [1.25, 3.45].forEach((y) => { B.box(ox0 + IW / 2, 0.018, 0.012, (ox0 - IW / 2) / 2, y, ZB + 0.006, joint); [[-IW / 2, -DW / 2 - 0.25], [DW / 2 + 0.25, IW / 2]].forEach(([a, b]) => B.box(b - a, 0.018, 0.012, (a + b) / 2, y, ZF - 0.006, joint)); });
  for (let x = -IW / 2 + 2.3; x < ox0; x += 2.3) B.box(0.018, IH, 0.012, x, IH / 2, ZB + 0.006, joint);
  // framed prints with picture lights
  const tl = new THREE.TextureLoader();
  const print = (src, x, y, z, ry, w = 1.7, hh = 1.06) => {
    const t = tl.load(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, hh + 0.1, 0.04), M.gloss); g.add(fr);
    const mat = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, hh - 0.06), new THREE.MeshStandardMaterial({ map: t, roughness: 0.42, envMapIntensity: 0.6 })); mat.position.z = 0.022; g.add(mat);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 0.05), M.led); lamp.position.set(0, hh / 2 + 0.16, 0.12); g.add(lamp);
    const wash = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.1, hh * 0.8), new THREE.MeshBasicMaterial({ map: poolTexW, color: new THREE.Color(0xfff3e4).multiplyScalar(0.22), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); wash.position.set(0, hh * 0.18, 0.03); g.add(wash);
  };
  const poolTexW = radialTex([[0, "rgba(255,255,255,1)"], [1, "rgba(255,255,255,0)"]]);
  print("../img/car-red-profile.webp", -5.35, 2.15, ZB + 0.04, 0);
  print("../img/car-chameleon.webp", -5.1, 2.1, ZF - 0.04, Math.PI, 1.3, 1.3);
  print("../img/car-nardo-rear.webp", 5.2, 2.1, ZF - 0.04, Math.PI);
  // exit sign, extinguisher, clock
  B.box(0.46, 0.17, 0.05, 0, DH + 0.42, ZF - 0.04, glow(0x1fd46a, 1.6));
  B.add(new THREE.CylinderGeometry(0.085, 0.085, 0.52, 20), M.red, -3.55, 0.5, ZF - 0.14); B.add(new THREE.CylinderGeometry(0.04, 0.05, 0.08, 12), M.gloss, -3.55, 0.8, ZF - 0.14);
  B.box(0.2, 0.2, 0.01, -3.55, 1.25, ZF - 0.01, M.red);
  const clk = new THREE.Mesh(new THREE.CircleGeometry(0.28, 48), new THREE.MeshStandardMaterial({ map: clockTex(), roughness: 0.4 })); clk.position.set(3.35, 3.35, ZB + 0.03); scene.add(clk);
  B.add(new THREE.TorusGeometry(0.29, 0.02, 10, 48), M.gloss, 3.35, 3.35, ZB + 0.03);
  // spiral ducts along both sides of the ceiling
  const ductG = new THREE.CylinderGeometry(0.2, 0.2, 1.18, 24, 1, true), collar = new THREE.TorusGeometry(0.205, 0.018, 8, 32);
  [-6.1, 6.1].forEach((x) => { for (let z = ZB + 0.8; z < ZF - 0.6; z += 1.2) { B.add(ductG, M.alu, x, IH - 0.34, z, Math.PI / 2); B.add(collar, M.alu, x, IH - 0.34, z + 0.6); } [ZB + 1.6, -2.4, 1.2].forEach((z) => B.box(0.03, 0.3, 0.03, x, IH - 0.12, z, M.frame)); });
  // hose reel on the right wall, detailing cart with bottles on the left
  B.add(new THREE.CylinderGeometry(0.26, 0.26, 0.14, 32), M.red, IW / 2 - 0.12, 1.7, 0.5, 0, 0, Math.PI / 2);
  B.add(new THREE.TorusGeometry(0.2, 0.035, 10, 32), M.gloss, IW / 2 - 0.21, 1.7, 0.5, 0, Math.PI / 2, 0);
  B.box(0.55, 0.78, 0.45, -IW / 2 + 1.6, 0.42, 1.7, M.gloss); B.box(0.58, 0.03, 0.48, -IW / 2 + 1.6, 0.82, 1.7, M.alu);
  [[0x1c6fd8, -0.15], [0xe8e8ea, 0], [0xc71024, 0.15]].forEach(([c, dx]) => { const bm = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, clearcoat: 1, transmission: 0 }); B.add(new THREE.CylinderGeometry(0.045, 0.05, 0.24, 14), bm, -IW / 2 + 1.6 + dx, 0.96, 1.7); });

  // ceiling: hex LED field in a lit frame, raised sectional door inside the opening
  const hexG = new THREE.RingGeometry(0.445, 0.5, 6); hexG.rotateX(Math.PI / 2); hexG.rotateY(Math.PI / 6);
  const R = 0.5, dx = R * Math.sqrt(3), dy = R * 1.5, cells = [], hx = 4.4, hz0 = ZB + 1.4, hz1 = ZF - 0.9;
  for (let r = -12; r <= 12; r++) for (let c = -8; c <= 8; c++) { const x = c * dx + (r & 1 ? dx / 2 : 0), z = -2 + r * dy; if (Math.abs(x) < hx && z > hz0 && z < hz1) cells.push([x, z]); }
  const hex = new THREE.InstancedMesh(hexG, new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(2.2), side: THREE.DoubleSide }), cells.length);
  const m4 = new THREE.Matrix4(); cells.forEach(([x, z], i) => { m4.makeTranslation(x, IH - 0.03, z); hex.setMatrixAt(i, m4); }); scene.add(hex);
  const fx = hx + 0.65, fz0 = hz0 - 0.55, fz1 = hz1 + 0.55;
  B.box(fx * 2 + 0.1, 0.05, 0.1, 0, IH - 0.03, fz0, M.led); B.box(fx * 2 + 0.1, 0.05, 0.1, 0, IH - 0.03, fz1, M.led);
  B.box(0.1, 0.05, fz1 - fz0, -fx, IH - 0.03, (fz0 + fz1) / 2, M.led); B.box(0.1, 0.05, fz1 - fz0, fx, IH - 0.03, (fz0 + fz1) / 2, M.led);
  for (let k = 0; k < 5; k++) { B.box(DW, 0.03, 0.62, 0, IH - 0.25, ZF - 0.5 - k * 0.64, M.alu); B.box(DW - 0.1, 0.012, 0.56, 0, IH - 0.27, ZF - 0.5 - k * 0.64, M.glass); }
  B.box(0.05, 0.05, 3.3, -DW / 2, IH - 0.24, ZF - 1.75, M.frame); B.box(0.05, 0.05, 3.3, DW / 2, IH - 0.24, ZF - 1.75, M.frame);

  // floor: mirror + painted epoxy veil (bay lines, stop bar, drain)
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(IW, ID), new THREE.MeshBasicMaterial({ map: floorTex({ w: 3.4, l: 6.2 }), transparent: true, opacity: 0.74, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  veil.rotation.x = -Math.PI / 2; veil.position.set(0, 0.004, ZF - ID / 2); scene.add(veil);

  /* ---- lights ---- */
  scene.add(new THREE.HemisphereLight(0x9aa6c0, 0x0a0a0c, 0.35));
  const bay = new THREE.PointLight(0xffffff, 14, 15, 1.4); bay.position.set(0, 4.0, -1.2); scene.add(bay);
  const bay2 = new THREE.PointLight(0xffffff, 10, 13, 1.4); bay2.position.set(0, 4.0, -5); scene.add(bay2);
  const spill = new THREE.SpotLight(0xffffff, 3, 11, 0.55, 1, 2); spill.position.set(0, 3.4, ZF - 1); spill.target.position.set(0, 0, ZF + 3.5); scene.add(spill, spill.target);
  const canopy = new THREE.SpotLight(0xfff0dc, 3.2, 7, 0.85, 0.95, 2); canopy.position.set(0, cy - 0.15, FZ + 1.5); canopy.target.position.set(0, 0, FZ + 2); scene.add(canopy, canopy.target);
  if (!small) { const office = new THREE.PointLight(0xffc890, 4, 5, 1.6); office.position.set(5.6, 2.6, ZB + 0.9); scene.add(office); const lib2 = new THREE.PointLight(0xf2f4ff, 3, 4, 1.6); lib2.position.set(-5.8, 1.6, -3.4); scene.add(lib2); }

  B.flush();

  const rm = new THREE.Matrix4();
  return {
    mirror: ground,
    update(dt, t) {
      skyU.uT.value = t || 0;
      rainU.uT.value = t || 0;
      for (let i = 0; i < SN; i++) { const d = spl[i]; d[2] += dt * 2.4; if (d[2] > 1) { d[2] -= 1; d[0] = THREE.MathUtils.randFloatSpread(22); d[1] = FZ + 0.8 + Math.random() * 30; } const k = d[2], sc = 0.5 + k * 1.9; rm.makeScale(sc, 1, sc).setPosition(d[0], 0.014, d[1]); splash.setMatrixAt(i, rm); const c = (1 - k) * (1 - k) * (1 - k) * 0.22; splash.instanceColor.setXYZ(i, c, c, c * 1.08); }
      splash.instanceMatrix.needsUpdate = true; splash.instanceColor.needsUpdate = true;
    },
  };
}

/* ---------- night street environment for outside surfaces ---------- */
function nightEnv(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x05070c);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), new THREE.MeshBasicMaterial({ color: 0x0b1020, side: THREE.BackSide })); s.add(sky);
  const blob = (x, y, z, w, h, col, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  blob(-6, 6, 8, 1.2, 0.5, 0xffb070, 4); blob(7, 6, -4, 1.2, 0.5, 0xffb070, 4); blob(-6, 6, -12, 1, 0.4, 0xffb070, 3);
  blob(0, 1.5, -10, 6, 2.6, 0xf0f2f6, 1.2);                                // the open studio door
  blob(10, 2.5, -9, 8, 3.5, 0xffc58a, 0.7);                               // lit facade
  blob(-3, 1.5, -10, 0.3, 3, 0xff2238, 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: 0x020203 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -2; s.add(floor);
  const pm = new THREE.PMREMGenerator(renderer); const t = pm.fromScene(s, 0.03).texture; pm.dispose(); return t;
}

/* ---------- environment that matches the bay: hex field, tubes, door glow ---------- */
export function bayEnv(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x030304);
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(3.2), side: THREE.DoubleSide });
  const hex = new THREE.RingGeometry(0.98, 1.12, 6);
  const R = 1.18, dx = R * Math.sqrt(3), dy = R * 1.5;
  for (let r = -2; r <= 2; r++) for (let c = -3; c <= 3; c++) { const m = new THREE.Mesh(hex, mat); m.rotation.x = Math.PI / 2; m.rotation.z = Math.PI / 6; m.position.set(c * dx + (r % 2 ? dx / 2 : 0), 5.5, r * dy); s.add(m); }
  const frame = new THREE.Mesh(new THREE.RingGeometry(7.6, 7.9, 4, 1), mat); frame.rotation.x = Math.PI / 2; frame.rotation.z = Math.PI / 4; frame.position.y = 5.5; s.add(frame);
  const strip = (x, z, ry, k, col = 0xffffff, w = 0.35, h = 6) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, 1.4, z); m.rotation.y = ry; s.add(m); };
  [-4, -1.4, 1.2, 3.8].forEach((z) => { strip(-6, z, Math.PI / 2, 3.2); strip(6, z, -Math.PI / 2, 2.6); });
  strip(0, -7, 0, 2.2, 0xf2f4f8, 6, 2);                                  // backlit wall
  strip(-3.6, 6.5, Math.PI, 3, 0xc71024, 0.4, 5);                         // red door neon
  strip(1.5, 6.5, Math.PI, 0.6, 0xffb070, 4, 3);                          // warm night outside the door
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ color: 0x0b0b0c })); floor.rotation.x = -Math.PI / 2; floor.position.y = -2.5; s.add(floor);
  const pm = new THREE.PMREMGenerator(renderer); const t = pm.fromScene(s, 0.02).texture; pm.dispose(); return t;
}

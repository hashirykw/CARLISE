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
  const flush = () => { for (const [mat, geos] of groups) { const mesh = new THREE.Mesh(mergeGeometries(geos), mat); mesh.matrixAutoUpdate = false; mesh.updateMatrix(); scene.add(mesh); geos.forEach((g) => g.dispose()); } groups.clear(); };
  return { add, box, flush };
}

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

const finGlow = () => canvasTex(256, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, "#3a2414"); gr.addColorStop(0.08, "#c98a52"); gr.addColorStop(0.44, "#f4c58e"); gr.addColorStop(0.47, "#0d0907"); gr.addColorStop(0.53, "#0d0907");
  gr.addColorStop(0.56, "#ffd3a0"); gr.addColorStop(0.95, "#e9a064"); gr.addColorStop(1, "#2a1a10");
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});

const filmLibrary = () => canvasTex(1536, 640, (g, w, h) => {
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#d9dbe0"); bg.addColorStop(0.75, "#f4f5f7"); bg.addColorStop(0.76, "#2a2b2f"); bg.addColorStop(1, "#141518");
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = "#ffffff"; g.fillRect(0, 26, w, 10);                                        // ceiling light line
  const cols = ["#b3121c", "#3a1f5c", "#6b6e72", "#123a7a", "#7b3f9a", "#0f5a3a", "#b89b6a", "#e0561b", "#e8b10f", "#63c9c0", "#141518", "#c7c9cc", "#8a1020", "#1f2e4a"];
  const n = cols.length, gap = w / (n + 1);
  cols.forEach((c, i) => {
    const x = gap * (i + 0.6), rw = gap * 0.55, top = h * 0.16, bot = h * 0.74;
    const gr = g.createLinearGradient(x, 0, x + rw, 0); gr.addColorStop(0, "rgba(0,0,0,.55)"); gr.addColorStop(0.35, c); gr.addColorStop(0.55, c); gr.addColorStop(0.7, "rgba(255,255,255,.35)"); gr.addColorStop(1, "rgba(0,0,0,.6)");
    g.fillStyle = c; g.fillRect(x, top, rw, bot - top); g.fillStyle = gr; g.fillRect(x, top, rw, bot - top);
    g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x - 4, bot, rw + 8, 10);
  });
  g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(0, h * 0.76, w, 6);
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
  // bay outline with corner ticks, red stop bar at the nose
  g.strokeStyle = "rgba(235,238,242,.85)"; g.lineWidth = 0.05 * M;
  g.strokeRect(X(-bay.w / 2), Z(-bay.l / 2), bay.w * M, bay.l * M);
  g.fillStyle = "#b5121f"; g.fillRect(X(-0.8), Z(-bay.l / 2) - 0.2 * M, 1.6 * M, 0.08 * M);
  g.lineWidth = 0.02 * M; g.strokeStyle = "rgba(235,238,242,.35)";
  for (let k = 0; k < 7; k++) { const z = -bay.l / 2 + 0.3 + k * 0.12; g.beginPath(); g.moveTo(X(bay.w / 2 + 0.25), Z(z)); g.lineTo(X(bay.w / 2 + 0.55), Z(z)); g.stroke(); g.beginPath(); g.moveTo(X(-bay.w / 2 - 0.25), Z(z)); g.lineTo(X(-bay.w / 2 - 0.55), Z(z)); g.stroke(); }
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
  const lib = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: filmLibrary(), color: new THREE.Color(0xffffff).multiplyScalar(0.95) }));
  lib.position.set((sx0 + sx1) / 2, (sy0 + sy1) / 2, FZ + 0.02); scene.add(lib);
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), ext.glass); gl.position.set(lib.position.x, lib.position.y, FZ + 0.16); gl.renderOrder = 3; scene.add(gl);
  for (let x = sx0; x <= sx1 + 0.01; x += sw / 4) B.box(0.07, sh + 0.1, 0.16, x, (sy0 + sy1) / 2, FZ + 0.12, M.frame);
  B.box(sw + 0.1, 0.09, 0.18, (sx0 + sx1) / 2, sy1 + 0.02, FZ + 0.12, M.frame); B.box(sw + 0.1, 0.09, 0.18, (sx0 + sx1) / 2, sy0, FZ + 0.12, M.frame);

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
  const logoTex = new THREE.TextureLoader().load("img/logo-word-dark.png"); logoTex.colorSpace = THREE.SRGBColorSpace; logoTex.anisotropy = 8;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 3.9 * 124 / 923), new THREE.MeshBasicMaterial({ map: logoTex, transparent: true, color: new THREE.Color(0xffffff).multiplyScalar(2.2), depthWrite: false }));
  sign.position.set(0, cy + 1.05, FZ + 0.03); scene.add(sign);
  B.box(1.4, 0.03, 0.03, 0, cy + 0.62, FZ + 0.03, M.neon);

  /* ---- forecourt, road, street ----
     One mirror runs under the street and the workshop. The surfaces on top are
     painted veils: dry stone and asphalt hide it, puddles and tyre tracks let it through. */
  const GZ0 = ZB - 0.1, GZ1 = FZ + 54;
  const ground = new Reflector(new THREE.PlaneGeometry(W + 10, GZ1 - GZ0), { textureWidth: small ? 512 : 1400, textureHeight: small ? 512 : 1400, color: 0x9a9a9a });
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, (GZ0 + GZ1) / 2); scene.add(ground);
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
  const beams = [];
  lamps.forEach(([x, z], i) => {
    const s = x < 0 ? 1 : -1;
    B.box(0.14, 7, 0.14, x, 3.5, z, ext.frame); B.box(1.8, 0.1, 0.22, x + s * 0.8, 7, z, ext.frame);
    B.box(0.7, 0.05, 0.24, x + s * 1.45, 6.93, z, M.warm);
    const bm = beam(0xffb977, 2.4, 6.9, 0.18); bm.position.set(x + s * 1.45, 3.47, z); scene.add(bm); beams.push(bm);
    if (!small || i === 0) { const l = new THREE.PointLight(0xffb070, 34, 16, 1.6); l.position.set(x + s * 1.45, 6.4, z); scene.add(l); }
    pool(x + s * 1.45, z, 3.6, 0xffb070, 0.32, 1);
  });
  const poolTex = radialTex([[0, "rgba(255,255,255,1)"], [0.35, "rgba(255,255,255,.35)"], [1, "rgba(255,255,255,0)"]]);
  pools.forEach(([x, z, r, col, k, st]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2 * st), new THREE.MeshBasicMaterial({ map: poolTex, color: new THREE.Color(col).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.012, z); m.renderOrder = 2; scene.add(m);
  });

  // night sky
  const sky = new THREE.Mesh(new THREE.SphereGeometry(70, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: "varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = mix(vec3(0.04,0.055,0.09), vec3(0.006,0.008,0.015), smoothstep(0.0, 0.5, h)); c += vec3(0.28,0.05,0.06) * exp(-pow(h*8.0,2.0)) * 0.18; gl_FragColor = vec4(c,1.); }" }));
  scene.add(sky);

  // rain: instanced streaks, falling and drifting
  const RN = small ? 380 : 1100;
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.007, 0.5, 0.007), new THREE.MeshBasicMaterial({ color: 0xaab9d8, transparent: true, opacity: 0.32, depthWrite: false }), RN);
  const drops = Array.from({ length: RN }, () => [THREE.MathUtils.randFloatSpread(32), Math.random() * 10, FZ + 0.9 + Math.random() * 34, 7 + Math.random() * 4]);
  rain.frustumCulled = false; scene.add(rain);
  // splashes: small rings that open and fade where drops land
  const SN = small ? 70 : 220;
  const splash = new THREE.InstancedMesh(new THREE.RingGeometry(0.035, 0.05, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), SN);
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
    update(dt) {
      for (let i = 0; i < RN; i++) { const d = drops[i]; d[1] -= d[3] * dt; d[0] += dt * 0.6; if (d[1] < 0) { d[1] += 10; d[0] = THREE.MathUtils.randFloatSpread(32); } rm.makeTranslation(d[0], d[1], d[2]); rain.setMatrixAt(i, rm); }
      rain.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < SN; i++) { const d = spl[i]; d[2] += dt * 1.6; if (d[2] > 1) { d[2] -= 1; d[0] = THREE.MathUtils.randFloatSpread(22); d[1] = FZ + 0.8 + Math.random() * 30; } const k = d[2], sc = 0.6 + k * 3.2; rm.makeScale(sc, 1, sc).setPosition(d[0], 0.014, d[1]); splash.setMatrixAt(i, rm); const c = (1 - k) * (1 - k) * 0.55; splash.instanceColor.setXYZ(i, c, c, c * 1.08); }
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

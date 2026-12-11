// Carlise Wrap Studio — 3D car you can wrap in any Carlise colour.
// Model: "Ferrari 458 Italia" by vicent091036, CC BY 4.0 (via the three.js examples).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { reduce, POSTER, lin, ease, studioEnv, radialTex, makeRenderer, runWhenVisible } from "./common.js";

const FINISH = {
  gloss: { rough: 0.16, cc: 1, ccr: 0.03 },
  satin: { rough: 0.38, cc: 0.35, ccr: 0.35 },
  matte: { rough: 0.62, cc: 0, ccr: 0.6 },
};
const VIEWS = {
  front: [4.7, 1.45, -5.2],
  side: [7.4, 1.05, 0.01],
  rear: [-4.4, 1.5, 5.0],
  top: [0.01, 7.6, 0.6],
};

export function car(host) {
  const colors = (() => { try { return JSON.parse(document.getElementById("cl-colors").textContent); } catch { return []; } })();
  const compact = host.dataset.compact !== undefined;
  const status = host.querySelector("[data-car-status]");

  const renderer = makeRenderer(host);
  renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene();
  scene.environment = studioEnv(renderer, true);
  scene.environmentIntensity = 0;

  const camera = new THREE.PerspectiveCamera(compact ? 30 : 34, 1, 0.1, 100);
  camera.position.set(...VIEWS.front);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.06; controls.enablePan = false;
  controls.minDistance = 4.2; controls.maxDistance = 11; controls.maxPolarAngle = Math.PI * 0.49; controls.minPolarAngle = 0.15;
  controls.target.set(0, 0.55, 0);
  controls.autoRotate = !reduce; controls.autoRotateSpeed = 0.55;
  controls.enableZoom = !compact;
  renderer.domElement.style.touchAction = compact ? "pan-y" : "none";
  controls.addEventListener("start", () => { controls.autoRotate = false; clearTimeout(idleT); });
  let idleT; controls.addEventListener("end", () => { idleT = setTimeout(() => (controls.autoRotate = !reduce), 6000); });

  // stage: turntable disc, soft pool of light, red rim strip glow
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.65, 0.08, 160), new THREE.MeshPhysicalMaterial({ color: 0x0b0b0c, roughness: 0.42, metalness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25 }));
  disc.position.y = -0.04; scene.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.62, 0.008, 8, 240), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff2a3f).multiplyScalar(1.4) }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.002; scene.add(ring);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshBasicMaterial({ map: radialTex([[0, "rgba(255,255,255,.09)"], [0.3, "rgba(255,255,255,.03)"], [1, "rgba(255,255,255,0)"]]), transparent: true, depthWrite: false }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = -0.079; scene.add(pool);
  const key = new THREE.SpotLight(0xffffff, 0, 20, 0.5, 0.8, 1.2); key.position.set(0, 8, 2); scene.add(key, key.target);
  const red = new THREE.PointLight(0xc71024, 0, 14, 1.4); red.position.set(-4, 1.2, -3); scene.add(red);

  // paint & film materials
  const first = colors[0] || { hex: "#B3121C", metal: 0.05, rough: 0.16 };
  const body = new THREE.MeshPhysicalMaterial({ color: lin(first.hex), metalness: 0.35, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.35, iridescenceIOR: 1.8, iridescenceThicknessRange: [220, 820] });
  const details = new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 1, roughness: 0.32 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0a0a0c, metalness: 0.1, roughness: 0.03, transparent: true, opacity: 0.55, envMapIntensity: 1.6, clearcoat: 1 });
  const wheels = [];

  const draco = new DRACOLoader(); draco.setDecoderPath("js/draco/");
  const loader = new GLTFLoader(); loader.setDRACOLoader(draco);
  const group = new THREE.Group(); scene.add(group);
  loader.load("models/ferrari.glb", (gltf) => {
    const m = gltf.scene.children[0];
    m.getObjectByName("body").material = body;
    ["rim_fl", "rim_fr", "rim_rr", "rim_rl", "trim"].forEach((n) => { const o = m.getObjectByName(n); if (o) o.material = details; });
    const g = m.getObjectByName("glass"); if (g) g.material = glass;
    ["yellow_trim", "blue"].forEach((n) => { const o = m.getObjectByName(n); if (o) o.visible = false; }); // no third-party badges
    const capMat = new THREE.MeshStandardMaterial({ color: 0x151517, metalness: 0.6, roughness: 0.35 });
    m.traverse((o) => { if (o.name === "centre") o.traverse((c) => { if (c.isMesh) c.material = capMat; }); });
    ["wheel_fl", "wheel_fr", "wheel_rl", "wheel_rr"].forEach((n) => { const o = m.getObjectByName(n); if (o) wheels.push(o); });
    const ao = new THREE.Mesh(new THREE.PlaneGeometry(0.655 * 4, 1.3 * 4), new THREE.MeshBasicMaterial({ map: new THREE.TextureLoader().load("models/ferrari_ao.png"), blending: THREE.MultiplyBlending, toneMapped: false, transparent: true, premultipliedAlpha: true }));
    ao.rotation.x = -Math.PI / 2; ao.renderOrder = 2; m.add(ao);
    group.add(m); loaded = true;
    if (status) status.hidden = true;
    host.classList.add("is-live");
    host.dispatchEvent(new CustomEvent("car:ready", { bubbles: true }));
  }, (e) => { if (status && e.total) status.textContent = `Loading 3D car ${Math.round((e.loaded / e.total) * 100)}%`; }, () => { if (status) status.textContent = "The 3D car couldn't load on this device."; });

  // state + transitions
  let loaded = false, intro = POSTER ? 1 : 0;
  const st = { c: lin(first.hex), metal: first.metal, iri: first.iri ? 1 : 0, fin: "gloss", vlt: 35 };
  let from = null, k = 1;
  function apply() { from = { c: body.color.clone(), m: body.metalness, r: body.roughness, cc: body.clearcoat, ccr: body.clearcoatRoughness, i: body.iridescence, o: glass.opacity }; k = 0; }
  function target() { const f = FINISH[st.fin]; return { c: st.c, m: Math.min(0.9, st.metal * 1.1 + 0.18), r: Math.max(f.rough, st.metal > 0.4 && st.fin === "gloss" ? 0.24 : f.rough), cc: f.cc, ccr: f.ccr, i: st.iri, o: 0.95 - (st.vlt / 100) * 0.85 }; }
  (function init() { const t = target(); body.metalness = t.m; body.roughness = t.r; body.iridescence = t.i; glass.opacity = t.o; })();

  host.addEventListener("car:color", (e) => { const c = colors.find((x) => x.id === e.detail); if (!c) return; st.c = lin(c.hex); st.metal = c.metal; st.iri = c.iri ? 1 : 0; apply(); });
  host.addEventListener("car:finish", (e) => { st.fin = e.detail; apply(); });
  host.addEventListener("car:tint", (e) => { st.vlt = +e.detail; apply(); });
  let flyTo = null;
  host.addEventListener("car:view", (e) => { const v = VIEWS[e.detail]; if (!v) return; controls.autoRotate = false; flyTo = { from: camera.position.clone(), to: new THREE.Vector3(...v).multiplyScalar(fitK), t: 0 }; });
  host.dataset.ready = "1";
  ["color", "finish", "tint"].forEach((k) => { if (host.dataset[k]) host.dispatchEvent(new CustomEvent("car:" + k, { detail: host.dataset[k] })); });

  let fitK = 1;
  function resize() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, w < 760 ? 1.5 : 2)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = w / h < 1 ? 40 : compact ? 30 : 34; camera.updateProjectionMatrix();
    const k = w / h < 0.8 ? 1.32 : w / h < 1.2 ? 1.18 : 1;
    if (k !== fitK) { camera.position.multiplyScalar(k / fitK); controls.maxDistance = 11 * k; fitK = k; }
  }
  new ResizeObserver(resize).observe(host); resize();

  function frame(dt) {
    if (intro < 1) { intro = Math.min(1, intro + dt / 1.8); }
    const e = ease(intro);
    scene.environmentIntensity = 0.05 + 0.95 * e; key.intensity = 40 * e; red.intensity = 2.2 * e; ring.material.opacity = e;
    if (k < 1 && from) {
      k = Math.min(1, k + dt / 0.85); const q = ease(k), t = target();
      body.color.copy(from.c).lerp(t.c, q); body.metalness = THREE.MathUtils.lerp(from.m, t.m, q); body.roughness = THREE.MathUtils.lerp(from.r, t.r, q);
      body.clearcoat = THREE.MathUtils.lerp(from.cc, t.cc, q); body.clearcoatRoughness = THREE.MathUtils.lerp(from.ccr, t.ccr, q);
      body.iridescence = THREE.MathUtils.lerp(from.i, t.i, q); glass.opacity = THREE.MathUtils.lerp(from.o, t.o, q);
    }
    if (flyTo) { flyTo.t = Math.min(1, flyTo.t + dt / 1.1); camera.position.lerpVectors(flyTo.from, flyTo.to, ease(flyTo.t)); if (flyTo.t >= 1) flyTo = null; }
    controls.update(dt);
    renderer.render(scene, camera);
  }

  const SHOT = new URLSearchParams(location.search).get("shot");
  if (SHOT) { cinematic(SHOT); return; }
  async function cinematic(name) {
    const { Reflector } = await import("three/examples/jsm/objects/Reflector.js");
    const S = {
      profile: { pos: [-0.2, 0.55, 6.4], tgt: [0, 0.48, 0], fov: 30, col: "ferrari-red" },
      wheel: { pos: [1.9, 0.42, -2.55], tgt: [0.85, 0.34, -1.35], fov: 26, col: "midnight-purple" },
      front: { pos: [2.6, 0.9, -4.3], tgt: [0.15, 0.55, -1.6], fov: 24, col: "nardo-grey" },
      rear: { pos: [-3.6, 1.0, 4.6], tgt: [0, 0.5, 0.4], fov: 28, col: "chameleon" },
      hero: { pos: [4.9, 1.1, -4.6], tgt: [0, 0.45, 0], fov: 30, col: "ferrari-red" },
      gold: { pos: [-4.8, 0.9, -3.9], tgt: [0, 0.45, 0], fov: 30, col: "champagne-gold" },
      emerald: { pos: [5.6, 1.6, 2.6], tgt: [0, 0.4, 0], fov: 30, col: "emerald-green" },
      top: { pos: [0.01, 8.2, 0.6], tgt: [0, 0, 0], fov: 34, col: "sapphire-blue" },
    }[name] || {};
    renderer.setClearColor(0x050506, 1);
    disc.visible = ring.visible = pool.visible = false;
    const mirror = new Reflector(new THREE.PlaneGeometry(40, 40), { textureWidth: 2048, textureHeight: 2048, color: 0x8a8a8a });
    mirror.rotation.x = -Math.PI / 2; mirror.position.y = -0.002; scene.add(mirror);
    const veil = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: 0x050506, transparent: true, opacity: 0.86 }));
    veil.rotation.x = -Math.PI / 2; veil.position.y = 0.001; scene.add(veil);
    const vig = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ map: radialTex([[0, "rgba(5,5,6,0)"], [0.25, "rgba(5,5,6,.2)"], [0.6, "rgba(5,5,6,1)"]]), transparent: true, depthWrite: false }));
    vig.rotation.x = -Math.PI / 2; vig.position.y = 0.003; scene.add(vig);
    // red neon light streaks (Centenario-style)
    const neon = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff1f36).multiplyScalar(3) });
    const arc = (pts, r) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 200, r, 8, false), neon); scene.add(m); };
    arc([[-7, 0.02, -2.6], [-2, 0.02, -3.1], [2, 0.02, -3.0], [7, 0.02, -2.2]], 0.012);
    arc([[-6, 2.4, -5.5], [-2, 3.1, -6], [3, 2.6, -6], [7, 1.2, -5]], 0.02);
    arc([[-7, 0.02, 2.7], [-2, 0.02, 3.2], [2, 0.02, 3.0], [7, 0.02, 2.3]], 0.008);
    const rl = new THREE.PointLight(0xff2a3f, 14, 9, 1.2); rl.position.set(0, 1.4, -3.4); scene.add(rl);
        key.intensity = 24; key.angle = 0.6; red.intensity = 8;
    scene.environmentIntensity = 0.85;
    camera.fov = S.fov || 30; camera.position.set(...(S.pos || VIEWS.front)); controls.target.set(...(S.tgt || [0, 0.5, 0])); controls.autoRotate = false;
    const c = colors.find((x) => x.id === S.col) || colors[0];
    body.color.copy(lin(c.hex)); body.metalness = Math.min(0.9, c.metal * 1.1 + 0.18); body.roughness = c.metal > 0.4 ? 0.24 : 0.16; body.iridescence = c.iri ? 1 : 0;
    glass.opacity = 0.8;
    const loop = () => { if (loaded) { camera.updateProjectionMatrix(); controls.update(); renderer.render(scene, camera); if (!window.__shotN) window.__shotN = 0; if (++window.__shotN === 20) window.__posterReady = true; } requestAnimationFrame(loop); };
    loop();
  }

  if (POSTER) {
    let n = 0; const loop = () => { frame(0.016); if (loaded && ++n === 30) window.__posterReady = true; requestAnimationFrame(loop); }; loop();
    return;
  }
  runWhenVisible(host, frame);
}

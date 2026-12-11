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
  const body = new THREE.MeshPhysicalMaterial({ color: lin(first.hex), metalness: 0.35, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.35, iridescenceIOR: 1.8, iridescenceThicknessMinimum: 220, iridescenceThicknessMaximum: 820 });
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

/* =========================================================
   HOME STORY: one continuous scroll film around the car.
   raw paint → clear PPF sweep → colour sweep → close-up →
   window tint → panels cut to fit → final hero
   ========================================================= */
export function carStory(host) {
  const section = host.closest("[data-story]");
  const steps = [...section.querySelectorAll("[data-step]")];
  const rail = section.querySelector("[data-rail]"), count = section.querySelector("[data-count]"), pct = section.querySelector("[data-pct]"), pbar = section.querySelector("[data-pbar]");
  const renderer = makeRenderer(host);
  renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene();
  scene.environment = hexEnv(renderer);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);

  // floor: soft reflective stage + red rim ring
  const disc = new THREE.Mesh(new THREE.CircleGeometry(9, 128), new THREE.MeshPhysicalMaterial({ color: 0x0a0a0b, roughness: 0.38, metalness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = -0.002; scene.add(disc);
  const fade = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ map: radialTex([[0, "rgba(6,6,7,0)"], [0.18, "rgba(6,6,7,0)"], [0.48, "rgba(6,6,7,1)"]]), transparent: true, depthWrite: false }));
  fade.rotation.x = -Math.PI / 2; fade.position.y = 0.001; scene.add(fade);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.9, 0.008, 8, 260), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff2a3f).multiplyScalar(1.4), transparent: true }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.003; scene.add(ring);
  const key = new THREE.SpotLight(0xffffff, 38, 22, 0.55, 0.8, 1.2); key.position.set(0, 8, 1); scene.add(key, key.target);
  const red = new THREE.PointLight(0xc71024, 3, 14, 1.4); red.position.set(-4, 1.4, -3); scene.add(red);
  const neon = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff2238).multiplyScalar(2.2), transparent: true, opacity: 0.85 });
  const tube = (pts, r) => scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 160, r, 6), neon));
  tube([[-9, 3.2, -7], [-3, 3.8, -8], [3, 3.6, -8], [9, 2.6, -6.5]], 0.018);
  tube([[-9, 0.02, -4.2], [0, 0.02, -4.6], [9, 0.02, -3.9]], 0.01);

  // paint with two scroll-driven sweeps
  const U = { uA: { value: -3 }, uB: { value: -3 }, uRaw: { value: new THREE.Color(0x5d5f63) }, uFrom: { value: new THREE.Color(0xd9dadd) }, uTo: { value: new THREE.Color(0xb3121c) }, uLine: { value: new THREE.Color(0xff2a3f) }, uOnA: { value: 0 }, uOnB: { value: 0 } };
  const body = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.28, roughness: 0.17, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.4 });
  body.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;").replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWP; uniform float uA, uB, uOnA, uOnB; uniform vec3 uRaw, uFrom, uTo, uLine;")
      .replace("#include <color_fragment>", "#include <color_fragment>\nfloat gA = 1.0 - smoothstep(uA - 0.05, uA + 0.05, vWP.z);\nfloat gB = 1.0 - smoothstep(uB - 0.05, uB + 0.05, vWP.z);\ndiffuseColor.rgb = mix(mix(uRaw, uFrom, gA), uTo, gB);")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(0.74, roughnessFactor, gA);")
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.clearcoat *= gA;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nfloat lA = exp(-pow((vWP.z - uA) / 0.03, 2.0)) * uOnA; float lB = exp(-pow((vWP.z - uB) / 0.03, 2.0)) * uOnB;\ntotalEmissiveRadiance += uLine * (lA + lB) * 3.0;");
  };
  const details = new THREE.MeshStandardMaterial({ color: 0xd8d8d8, metalness: 1, roughness: 0.3 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0a0a0c, metalness: 0.1, roughness: 0.03, transparent: true, opacity: 0.3, envMapIntensity: 1.6 });
  let edges = null, loaded = false;

  const draco = new DRACOLoader(); draco.setDecoderPath("js/draco/");
  const loader = new GLTFLoader(); loader.setDRACOLoader(draco);
  loader.load("models/ferrari.glb", (gltf) => {
    const m = gltf.scene.children[0];
    const b = m.getObjectByName("body"); b.material = body;
    ["rim_fl", "rim_fr", "rim_rr", "rim_rl", "trim"].forEach((n) => { const o = m.getObjectByName(n); if (o) o.material = details; });
    const g = m.getObjectByName("glass"); if (g) g.material = glass;
    ["yellow_trim", "blue"].forEach((n) => { const o = m.getObjectByName(n); if (o) o.visible = false; });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x151517, metalness: 0.6, roughness: 0.35 });
    m.traverse((o) => { if (o.name === "centre") o.traverse((c) => { if (c.isMesh) c.material = capMat; }); });
    // panel outlines ("every panel, cut to fit")
    b.updateWorldMatrix(true, true);
    const meshes = []; b.traverse((o) => o.isMesh && meshes.push(o));
    const eg = new THREE.Group();
    meshes.forEach((o) => { const l = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 28), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthTest: true })); l.matrixAutoUpdate = false; l.matrix.copy(o.matrixWorld); eg.add(l); });
    edges = eg; scene.add(eg);
    const ao = new THREE.Mesh(new THREE.PlaneGeometry(0.655 * 4, 1.3 * 4), new THREE.MeshBasicMaterial({ map: new THREE.TextureLoader().load("models/ferrari_ao.png"), blending: THREE.MultiplyBlending, toneMapped: false, transparent: true, premultipliedAlpha: true }));
    ao.rotation.x = -Math.PI / 2; ao.renderOrder = 2; m.add(ao);
    scene.add(m); loaded = true;
    section.classList.add("is-live");
  });

  // camera path (car nose points to -z)
  const P = (a) => new THREE.Vector3(...a);
  const KEYS = [
    { t: 0.0, pos: [5.4, 1.7, -6.0], tgt: [0, 0.5, 0] },
    { t: 0.18, pos: [3.2, 1.05, -3.9], tgt: [0, 0.5, -0.6] },
    { t: 0.36, pos: [-6.6, 1.15, 0.3], tgt: [0, 0.5, 0] },
    { t: 0.52, pos: [-2.0, 0.85, -3.2], tgt: [-0.6, 0.5, -1.7] },
    { t: 0.66, pos: [2.9, 1.25, 0.7], tgt: [0.3, 0.95, 0.2] },
    { t: 0.82, pos: [0.4, 7.4, 0.9], tgt: [0, 0, 0.1] },
    { t: 1.0, pos: [5.0, 1.45, -5.3], tgt: [0, 0.5, 0] },
  ];
  const posCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => P(k.pos)), false, "centripetal");
  const tgtCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => P(k.tgt)), false, "centripetal");
  // map scroll p → curve u so each key lands on its own t
  const toU = (p) => { for (let i = 1; i < KEYS.length; i++) if (p <= KEYS[i].t) { const a = KEYS[i - 1], b = KEYS[i]; return (i - 1 + (p - a.t) / (b.t - a.t)) / (KEYS.length - 1); } return 1; };
  const seg = (p, a, b) => THREE.MathUtils.clamp((p - a) / (b - a), 0, 1);

  let w = 0, h = 0, fitK = 1;
  function resize() { w = host.clientWidth; h = host.clientHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, w < 760 ? 1.5 : 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 0.8 ? 46 : w / h < 1.2 ? 38 : 32; fitK = w / h < 0.8 ? 1.35 : 1; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(host); resize();

  let target = 0, p = 0, mx = 0, my = 0, tmx = 0, tmy = 0, curStep = -1, intro = 0;
  const onScroll = () => { const r = section.getBoundingClientRect(); target = THREE.MathUtils.clamp(-r.top / (section.offsetHeight - innerHeight), 0, 1); };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  addEventListener("pointermove", (e) => { tmx = e.clientX / innerWidth - 0.5; tmy = e.clientY / innerHeight - 0.5; }, { passive: true });
  const tmpP = new THREE.Vector3(), tmpT = new THREE.Vector3();

  function frame(dt, t) {
    intro = Math.min(1, intro + dt / 1.6);
    p += (target - p) * Math.min(1, dt * (reduce ? 20 : 5));
    const u = toU(p);
    posCurve.getPoint(u, tmpP).multiplyScalar(fitK); tgtCurve.getPoint(u, tmpT);
    mx += (tmx - mx) * Math.min(1, dt * 2.5); my += (tmy - my) * Math.min(1, dt * 2.5);
    const breathe = reduce ? 0 : Math.sin(t * 0.5) * 0.06;
    camera.position.set(tmpP.x + mx * 0.35, tmpP.y + breathe - my * 0.2, tmpP.z);
    camera.lookAt(tmpT);
    // sweeps
    const a = seg(p, 0.06, 0.26), b = seg(p, 0.29, 0.47);
    U.uA.value = THREE.MathUtils.lerp(-2.7, 2.7, a); U.uOnA.value = a > 0 && a < 1 ? 1 : 0;
    U.uB.value = THREE.MathUtils.lerp(-2.7, 2.7, b); U.uOnB.value = b > 0 && b < 1 ? 1 : 0;
    glass.opacity = THREE.MathUtils.lerp(0.3, 0.9, seg(p, 0.58, 0.7));
    if (edges) { const e = seg(p, 0.72, 0.8) * (1 - seg(p, 0.9, 0.97)); edges.children.forEach((l) => (l.material.opacity = e)); }
    scene.environmentIntensity = 0.1 + 0.9 * ease(intro); key.intensity = 38 * ease(intro);
    // copy + rail
    const step = steps.reduce((acc, s, i) => (p >= +s.dataset.from ? i : acc), 0);
    if (step !== curStep) { curStep = step; steps.forEach((s, i) => s.classList.toggle("is-on", i === step)); if (count) count.textContent = `0${step + 1} / 0${steps.length}`; }
    if (rail) rail.style.transform = `scaleY(${p.toFixed(4)})`;
    if (pct) pct.textContent = Math.round(p * 100) + "%";
    if (pbar) pbar.style.width = (p * 100).toFixed(2) + "%";
    renderer.render(scene, camera);
  }
  if (POSTER) { target = p = Number(new URLSearchParams(location.search).get("p") || 0); let n = 0; const loop = () => { frame(0.016, 1); if (loaded && ++n === 30) window.__posterReady = true; requestAnimationFrame(loop); }; loop(); return; }
  runWhenVisible(host, frame);
}

function hexEnv(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x020202);
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(3.4), side: THREE.DoubleSide });
  const hex = new THREE.RingGeometry(0.98, 1.12, 6);
  const R = 1.18, dx = R * Math.sqrt(3), dy = R * 1.5;
  for (let r = -2; r <= 2; r++) for (let c = -3; c <= 3; c++) {
    const m = new THREE.Mesh(hex, mat); m.rotation.x = Math.PI / 2; m.rotation.z = Math.PI / 6; m.position.set(c * dx + (r % 2 ? dx / 2 : 0), 5.5, r * dy); s.add(m);
  }
  const strip = (x, z, ry, k, col = 0xffffff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, 1.2, z); m.rotation.y = ry; s.add(m); };
  strip(-5.5, 1, Math.PI / 2.3, 3.5); strip(5.5, 1, -Math.PI / 2.3, 2.6); strip(-3.6, -4.8, Math.PI / 5, 5, 0xc71024);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshBasicMaterial({ color: 0x080808 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -3; s.add(floor);
  const pm = new THREE.PMREMGenerator(renderer); const t = pm.fromScene(s, 0.02).texture; pm.dispose(); return t;
}

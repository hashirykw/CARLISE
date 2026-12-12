// Home hero: the car drives through the rain into the Carlise studio, then is wrapped.
// Model: "Ferrari 458 Italia" by vicent091036, CC BY 4.0 (via the three.js examples).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { reduce, lowPower, POSTER, ease, makeRenderer, runWhenVisible } from "./common.js";
import { buildGarage, bayEnv, G } from "./garage.js";

const seg = (p, a, b) => THREE.MathUtils.clamp((p - a) / (b - a), 0, 1);
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const smooth = (t) => t * t * (3 - 2 * t);

/* Carbon twill weave */
function carbonTex() {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
  g.fillStyle = "#0b0b0c"; g.fillRect(0, 0, 256, 256);
  const n = 16, s = 256 / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const on = ((x + y) >> 1) % 2 === 0, gr = on ? g.createLinearGradient(x * s, 0, x * s + s, 0) : g.createLinearGradient(0, y * s, 0, y * s + s); gr.addColorStop(0, "#111214"); gr.addColorStop(0.5, on ? "#2e3035" : "#24262a"); gr.addColorStop(1, "#0f1012"); g.fillStyle = gr; g.fillRect(x * s + 0.5, y * s + 0.5, s - 1, s - 1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); t.anisotropy = 8; return t;
}

/* Replaces non-finite pixels and caps HDR peaks before bloom */
const Sanitize = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
  fragmentShader: "uniform sampler2D tDiffuse; varying vec2 vUv; bool bad(float v){ return !(v >= 0.0) && !(v < 0.0); } void main(){ vec4 c = texture2D(tDiffuse, vUv); if (bad(c.r) || bad(c.g) || bad(c.b)) { vec2 px = 1.0 / vec2(textureSize(tDiffuse, 0)); vec3 acc = vec3(0.0); float n = 0.0; for (int i = 0; i < 8; i++) { float a = float(i) * 0.785398; vec3 q = texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * px * 2.0).rgb; if (!(bad(q.r) || bad(q.g) || bad(q.b))) { acc += q; n += 1.0; } } c = vec4(n > 0.0 ? acc / n : vec3(0.0), 1.0); } c.rgb = clamp(c.rgb, vec3(0.0), vec3(16.0)); c.a = 1.0; gl_FragColor = c; }",
};

/* Cinematic finish: soft vignette and fine grain */
const Finish = {
  uniforms: { tDiffuse: { value: null }, uT: { value: 0 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
  fragmentShader: "uniform sampler2D tDiffuse; uniform float uT; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }\nvoid main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 q = vUv - 0.5; float v = smoothstep(0.82, 0.22, length(q * vec2(1.0, 0.85))); c.rgb *= mix(0.6, 1.0, v); c.rgb += (h(vUv * 1000.0 + fract(uT) * 37.0) - 0.5) * 0.028; gl_FragColor = c; }",
};

/* Height of the car's top surfaces, seen from above: one orthographic GPU render, read back once. */
function heightField(renderer, meshes, inv, box, nx = 96, nz = 192) {
  const sc = new THREE.Scene(), mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide,
    vertexShader: "varying float vY; void main(){ vec4 wp = modelMatrix * vec4(position,1.); vY = wp.y; gl_Position = projectionMatrix * viewMatrix * wp; }",
    fragmentShader: "varying float vY; void main(){ gl_FragColor = vec4(clamp(vY / 2.0, 0.0, 1.0), 0.0, 0.0, 1.0); }" });
  meshes.forEach((o) => { const m = new THREE.Mesh(o.geometry, mat); m.matrixAutoUpdate = false; m.matrix.multiplyMatrices(inv, o.matrixWorld); sc.add(m); });
  const pad = 0.3, x0 = box.min.x - pad, x1 = box.max.x + pad, z0 = box.min.z - pad, z1 = box.max.z + pad;
  const cam = new THREE.OrthographicCamera(x0, x1, z1, z0, 0.1, 20);            // looking down: screen x = world x, screen y = world z
  cam.position.set(0, 10, 0); cam.up.set(0, 0, 1); cam.lookAt(0, 0, 0); cam.scale.x = -1; cam.updateMatrixWorld(true);
  const rt = new THREE.WebGLRenderTarget(nx, nz); const prev = renderer.getRenderTarget(), cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
  renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(sc, cam);
  const buf = new Uint8Array(nx * nz * 4); renderer.readRenderTargetPixels(rt, 0, 0, nx, nz, buf);
  renderer.setRenderTarget(prev); renderer.setClearColor(cc, ca); rt.dispose(); mat.dispose();
  let hgt = new Float32Array(nx * nz); for (let i = 0; i < nx * nz; i++) hgt[i] = (buf[i * 4] / 255) * 2;
  for (let pass = 0; pass < 2; pass++) { const o = new Float32Array(hgt); for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { let s = 0, n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const v = hgt[(j + b) * nx + i + a]; if (v > 0.05) { s += v; n++; } } if (hgt[j * nx + i] > 0.05 && n) o[j * nx + i] = s / n; } hgt = o; }
  const v = new THREE.Vector3();
  const at = (x, z) => { v.set(x, 0, z).project(cam); const fx = THREE.MathUtils.clamp((v.x * 0.5 + 0.5) * (nx - 1), 0, nx - 1.001), fz = THREE.MathUtils.clamp((v.y * 0.5 + 0.5) * (nz - 1), 0, nz - 1.001); const i = fx | 0, j = fz | 0, tx = fx - i, tz = fz - j; const g = (a, b) => hgt[b * nx + a]; return (g(i, j) * (1 - tx) + g(i + 1, j) * tx) * (1 - tz) + (g(i, j + 1) * (1 - tx) + g(i + 1, j + 1) * tx) * tz; };
  return at;
}

/* A clean film sheet: floats as a rippling rectangle, then settles onto the car
   nose → tail as `uProg` runs 0 → 1, and melts into the paint where it lands. */
function filmSheet(at, box, { color, opacity, rough, irid, enter, hover, tilt, line }) {
  const W = box.max.x - box.min.x + 0.3, L = box.max.z - box.min.z + 0.2, cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
  const geo = new THREE.PlaneGeometry(W, L, 72, 140); geo.rotateX(-Math.PI / 2); geo.translate(cx, 0, cz);
  const pos = geo.attributes.position, n = pos.count, aT = new Float32Array(n * 3), aN = new Float32Array(n * 3), aIn = new Float32Array(n), e = 0.04;
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = at(x, z), inside = y > 0.08 ? 1 : 0;
    let tx = x, tz = z, ty = y + 0.012;
    if (!inside) {                                                         // off the car: tuck the sheet onto the nearest edge, then it fades
      let found = false;
      for (let k = 1; k <= 30 && !found; k++) { const xx = x + (cx - x) * k / 30, zz = z + (cz - z) * k / 30 * 0.25, yy = at(xx, zz); if (yy > 0.08) { tx = xx; tz = zz; ty = yy * 0.85; found = true; } }
      if (!found) ty = 0.6;
    }
    aT[i * 3] = tx; aT[i * 3 + 1] = ty; aT[i * 3 + 2] = tz; aIn[i] = inside;
    const nx = -(at(x + e, z) - at(x - e, z)) / (2 * e), nz = -(at(x, z + e) - at(x, z - e)) / (2 * e), l = Math.hypot(nx, 1, nz);
    aN[i * 3] = THREE.MathUtils.clamp(nx / l, -0.9, 0.9); aN[i * 3 + 1] = 1 / l; aN[i * 3 + 2] = THREE.MathUtils.clamp(nz / l, -0.9, 0.9);
  }
  geo.setAttribute("aT", new THREE.BufferAttribute(aT, 3)); geo.setAttribute("aN", new THREE.BufferAttribute(aN, 3)); geo.setAttribute("aIn", new THREE.BufferAttribute(aIn, 1));
  const U = { uProg: { value: 0 }, uRise: { value: 0 }, uT: { value: 0 }, uZ0: { value: box.min.z }, uZ1: { value: box.max.z }, uHover: { value: hover }, uSpread: { value: 0.3 }, uEnter: { value: new THREE.Vector3(...enter) }, uTilt: { value: new THREE.Vector2(...tilt) }, uSize: { value: new THREE.Vector2(W, L) }, uLine: { value: new THREE.Color(line) }, uSeal: { value: new THREE.Color(0xff3045) } };
  const mat = new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.8, sheen: irid, sheenColor: new THREE.Color(0x9fc4ff), sheenRoughness: 0.35 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>
attribute vec3 aT; attribute vec3 aN; attribute float aIn;
uniform float uProg, uRise, uT, uZ0, uZ1, uHover, uSpread; uniform vec3 uEnter; uniform vec2 uTilt; varying float vE; varying float vIn;`)
      .replace("#include <beginnormal_vertex>", `float zn = clamp((position.z - uZ0) / (uZ1 - uZ0), 0.0, 1.0);
float kk = clamp((uProg * (1.0 + uSpread) - zn) / uSpread, 0.0, 1.0);
float e = kk * kk * (3.0 - 2.0 * kk); vE = e; vIn = aIn;
float ph = uT * 1.25;
float dYx = 0.075 * 2.1 * cos(position.x * 2.1 + ph) + uTilt.x, dYz = 0.06 * 1.5 * cos(position.z * 1.5 - uT * 1.0) + uTilt.y;
vec3 objectNormal = normalize(mix(normalize(vec3(-dYx, 1.0, -dYz)), aN, e));`)
      .replace("#include <begin_vertex>", `vec3 hp = vec3(position.x, uHover, position.z);
hp.y += 0.075 * sin(position.x * 2.1 + ph) + 0.06 * sin(position.z * 1.5 - uT * 1.0) + 0.025 * sin((position.x - position.z) * 3.3 + uT * 2.0);
hp.y += position.x * uTilt.x + position.z * uTilt.y;
hp += uEnter * (1.0 - uRise) * (1.0 + 0.15 * sin(position.z * 1.3 + uT));
vec3 transformed = mix(hp, aT, e);
transformed.y += sin(e * 3.14159) * 0.12;`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uRise; uniform vec2 uSize; uniform vec3 uLine, uSeal; varying float vE; varying float vIn;\nfloat rr(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }")
      .replace("#include <color_fragment>", `#include <color_fragment>
float dEdge = -rr((vUv - 0.5) * uSize, uSize * 0.5, 0.22);
if (dEdge < 0.0) discard;
float edge = 1.0 - smoothstep(0.0, 0.035, dEdge);
diffuseColor.a = mix(diffuseColor.a, 0.95, edge * (1.0 - vE));
diffuseColor.a *= uRise * (1.0 - smoothstep(0.82, 1.0, vE)) * mix(1.0, vIn, smoothstep(0.0, 0.12, vE));`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
totalEmissiveRadiance += uLine * edge * (1.0 - vE) * 1.4;
totalEmissiveRadiance += uSeal * exp(-pow((vE - 0.78) / 0.07, 2.0)) * 1.8 * step(0.02, vE) * vIn;`)
      .replace("#include <opaque_fragment>", "#include <opaque_fragment>\nif (!(gl_FragColor.r >= 0.0) || !(gl_FragColor.g >= 0.0) || !(gl_FragColor.b >= 0.0)) gl_FragColor = vec4(0.0);\ngl_FragColor.rgb = min(gl_FragColor.rgb, vec3(12.0));");
  };
  mat.defines = { USE_UV: "" };
  const mesh = new THREE.Mesh(geo, mat); mesh.renderOrder = 4; mesh.frustumCulled = false; mesh.visible = false;
  return { mesh, U };
}

export function carStory(host) {
  const section = host.closest("[data-story]");
  const steps = [...section.querySelectorAll("[data-step]")];
  const rail = section.querySelector("[data-rail]"), count = section.querySelector("[data-count]"), pct = section.querySelector("[data-pct]"), pbar = section.querySelector("[data-pbar]");
  const small = innerWidth < 760 || lowPower;
  const renderer = makeRenderer(host, { alpha: false });
  renderer.setClearColor(0x05070c, 1);
  renderer.toneMappingExposure = 1.02;
  const scene = new THREE.Scene();
  scene.environment = bayEnv(renderer);
  scene.fog = new THREE.Fog(0x10121b, 20, 88);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 120);
  const garage = buildGarage(scene, renderer, { small });

  /* ---- post: bloom on the LEDs and neon, vignette and grain ---- */
  let composer = null, finish = null;
  if (!small && !/nobloom/.test(location.search)) {
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: renderer.capabilities.isWebGL2 ? 4 : 0 }));
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new ShaderPass(Sanitize));                       // keep a stray NaN/Inf pixel from smearing through the bloom
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), 0.24, 0.22, 1.5));
    composer.addPass(new OutputPass());
    finish = new ShaderPass(Finish); composer.addPass(finish);
  }

  /* ---- the car ---- */
  const U = { uOff: { value: 0 }, uA: { value: -9 }, uB: { value: -9 }, uRaw: { value: new THREE.Color(0xeeeeef) }, uFrom: { value: new THREE.Color(0xf6f6f7) }, uTo: { value: new THREE.Color(0xb3121c) }, uLine: { value: new THREE.Color(0xff2a3f) }, uOnA: { value: 0 }, uOnB: { value: 0 } };
  const body = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.35, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.35 });
  body.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLP;").replace("#include <project_vertex>", "#include <project_vertex>\nvLP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLP; uniform float uOff, uA, uB, uOnA, uOnB; uniform vec3 uRaw, uFrom, uTo, uLine;")
      .replace("#include <color_fragment>", "#include <color_fragment>\nfloat cz = vLP.z - uOff; float gA = 1.0 - smoothstep(uA - 0.05, uA + 0.05, cz);\nfloat gB = 1.0 - smoothstep(uB - 0.05, uB + 0.05, cz);\ndiffuseColor.rgb = mix(mix(uRaw, uFrom, gA), uTo, gB);")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(0.6, roughnessFactor, gA);")
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.clearcoat *= mix(0.12, 1.0, gA);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nfloat lA = exp(-pow((cz - uA) / 0.03, 2.0)) * uOnA; float lB = exp(-pow((cz - uB) / 0.03, 2.0)) * uOnB;\ntotalEmissiveRadiance += uLine * (lA + lB) * 3.0;");
  };
  const details = new THREE.MeshStandardMaterial({ color: 0x1b1b1d, metalness: 0.9, roughness: 0.35 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0a0c10, metalness: 0, roughness: 0, transparent: true, opacity: 0.42, envMapIntensity: 2.4, clearcoat: 1 });
  const carG = new THREE.Group(); scene.add(carG);
  const wheels = [], lights = {}; let edges = null, loaded = false, clear = null, colour = null, zMin = -2.3, zMax = 2.3;
  const tail = new THREE.PointLight(0xff1a2a, 0, 2.6, 2); tail.position.set(0, 0.7, 2.6); carG.add(tail);
  const head = new THREE.SpotLight(0xfff4e6, 0, 18, 0.6, 0.95, 1.6); head.position.set(0, 0.7, -2.3); head.target.position.set(0, 0, -10); carG.add(head, head.target);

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
    ["wheel_fl", "wheel_fr", "wheel_rl", "wheel_rr"].forEach((n) => { const o = m.getObjectByName(n); if (o) wheels.push(o); });
    // premium detailing: forged wheels, red calipers, rubber, chrome, carbon, lit LEDs, leather cabin
    const carbon = carbonTex();
    const P = {
      rim: new THREE.MeshPhysicalMaterial({ color: 0x1c1d20, metalness: 1, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 1.4 }),
      spokes: new THREE.MeshPhysicalMaterial({ color: 0x2b2c30, metalness: 1, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.5 }),
      tyre: new THREE.MeshStandardMaterial({ color: 0x0e0e10, roughness: 0.88, metalness: 0, envMapIntensity: 0.35 }),
      disc: new THREE.MeshStandardMaterial({ color: 0x6f7177, metalness: 1, roughness: 0.42 }),
      caliper: new THREE.MeshPhysicalMaterial({ color: 0xb3121c, roughness: 0.3, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }),
      nuts: new THREE.MeshStandardMaterial({ color: 0xc9ccd2, metalness: 1, roughness: 0.18 }),
      chrome: new THREE.MeshStandardMaterial({ color: 0xe8eaee, metalness: 1, roughness: 0.06, envMapIntensity: 1.6 }),
      metal: new THREE.MeshStandardMaterial({ color: 0x6a6c72, metalness: 1, roughness: 0.32 }),
      plastic: new THREE.MeshStandardMaterial({ color: 0x141517, roughness: 0.62 }),
      grille: new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.5, metalness: 0.4 }),
      carbon: new THREE.MeshPhysicalMaterial({ map: carbon, color: 0xffffff, roughness: 0.35, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.3 }),
      leather: new THREE.MeshPhysicalMaterial({ color: 0x3a0c10, roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color(0x9a3a40), sheenRoughness: 0.5 }),
      cabinDark: new THREE.MeshStandardMaterial({ color: 0x121214, roughness: 0.7 }),
      cabinLight: new THREE.MeshStandardMaterial({ color: 0x2a2b2e, roughness: 0.6 }),
      carpet: new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 1 }),
      drl: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 2.6, roughness: 0.2 }),
      lens: new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.02, transparent: true, opacity: 0.35, envMapIntensity: 2, emissive: 0xfff4e6, emissiveIntensity: 0 }),
      tailLens: new THREE.MeshPhysicalMaterial({ color: 0x7a0610, roughness: 0.08, clearcoat: 1, emissive: 0xff1020, emissiveIntensity: 0.5 }),
    };
    lights.tail = P.tailLens; lights.head = P.lens;
    const setM = (name, mat) => m.traverse((o) => { if (o.isMesh && o.name === name) o.material = mat; });
    setM("chrome", P.chrome); setM("metal", P.metal); setM("plastic_gray", P.plastic); setM("grills", P.grille); setM("wipers", P.plastic);
    setM("carbon_fibre", P.carbon); setM("carbon_fibre_trim", P.carbon); setM("leather", P.leather); setM("interior_light", P.cabinDark); setM("interior_dark", P.cabinLight); setM("carpet", P.carpet);
    setM("leds", P.drl); setM("lights", P.lens); setM("lights_red", P.tailLens); setM("brakes", P.caliper); setM("trim", P.plastic);
    m.traverse((o) => { if (!o.isMesh) return; if (/^rim_/.test(o.name)) o.material = P.rim; else if (/^wheel_\d/.test(o.name)) o.material = P.spokes; else if (/^tire_/.test(o.name)) o.material = P.tyre; else if (/^brake_\d/.test(o.name)) o.material = P.disc; else if (/^nuts_/.test(o.name)) o.material = P.nuts; });
    carG.add(m); carG.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(carG.matrixWorld).invert();
    // film sheets settle onto a height map of the body and windscreen
    const parts = []; b.traverse((o) => o.isMesh && parts.push(o)); if (g) g.traverse((o) => o.isMesh && parts.push(o));
    const box = new THREE.Box3(); parts.forEach((o) => { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld))); });
    zMin = box.min.z; zMax = box.max.z;
    const at = heightField(renderer, parts, inv, box);
    clear = filmSheet(at, box, { color: 0xf2f6fb, opacity: 0.3, rough: 0.04, irid: 0.9, enter: [0, 2.0, 0.3], hover: 1.95, tilt: [-0.14, 0.08], line: 0xffffff });
    colour = filmSheet(at, box, { color: 0xb3121c, opacity: 0.86, rough: 0.14, irid: 0.1, enter: [4.2, 1.2, 0.3], hover: 1.9, tilt: [0.2, -0.03], line: 0xff4a5c });
    carG.add(clear.mesh, colour.mesh);
    const eg = new THREE.Group();
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }); eg.userData.mat = edgeMat;
    b.traverse((o) => { if (!o.isMesh) return; const l = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 28), edgeMat); l.matrixAutoUpdate = false; l.matrix.multiplyMatrices(inv, o.matrixWorld); eg.add(l); });
    edges = eg; carG.add(eg);
    const ao = new THREE.Mesh(new THREE.PlaneGeometry(0.655 * 4, 1.3 * 4), new THREE.MeshBasicMaterial({ map: new THREE.TextureLoader().load("models/ferrari_ao.png"), blending: THREE.MultiplyBlending, toneMapped: false, transparent: true, premultipliedAlpha: true }));
    ao.rotation.x = -Math.PI / 2; ao.position.y = 0.006; ao.renderOrder = 2; m.add(ao);
    loaded = true; section.classList.add("is-live");
    const vis = [clear.mesh, colour.mesh, eg].map((o) => [o, o.visible]); vis.forEach(([o]) => (o.visible = true));
    const done = () => vis.forEach(([o, v]) => (o.visible = v));
    (renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera))).then(done, done);
  });

  /* ---- the camera path ---- */
  const KEYS = [
    { t: 0.0, pos: [5.6, 2.3, 27.5], tgt: [0, 2.1, 8] },        // night street, the studio glowing ahead
    { t: 0.1, pos: [5.2, 2.2, 19.5], tgt: [0, 1.1, 6] },          // following the car to the door
    { t: 0.2, pos: [1.3, 1.05, 8.2], tgt: [0, 2.3, -1.5] },      // under the canopy, looking up at the hex field
    { t: 0.27, pos: [4.9, 2.7, -5.0], tgt: [0, 1.05, -0.2] },    // parked, the film sheet floating above
    { t: 0.38, pos: [3.3, 1.2, -4.0], tgt: [0, 0.75, -0.5] },    // clear film drapes on
    { t: 0.52, pos: [-5.6, 1.35, 0.6], tgt: [0, 0.75, 0] },      // side, colour film drapes on
    { t: 0.62, pos: [-2.0, 0.85, -3.1], tgt: [-0.6, 0.5, -1.7] }, // close-up
    { t: 0.665, pos: [0.4, 1.2, -4.6], tgt: [0.1, 0.7, -1.0] },  // round the nose
    { t: 0.71, pos: [2.9, 1.25, 0.8], tgt: [0.3, 0.95, 0.2] },   // tint
    { t: 0.84, pos: [4.4, 3.5, -3.6], tgt: [0, 0.3, 0] },        // high three-quarter, panels
    { t: 1.0, pos: [5.2, 1.4, -5.2], tgt: [0, 0.5, 0] },         // hero shot
  ];
  const P = (a) => new THREE.Vector3(...a);
  const posCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => P(k.pos)), false, "centripetal");
  const tgtCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => P(k.tgt)), false, "centripetal");
  const toU = (p) => { for (let i = 1; i < KEYS.length; i++) if (p <= KEYS[i].t) { const a = KEYS[i - 1], b = KEYS[i]; return (i - 1 + (p - a.t) / (b.t - a.t)) / (KEYS.length - 1); } return 1; };

  // hold the frame rate: drop render resolution when frames run long, raise it back when there is headroom
  let prMax = 1.6, prNow = 1.6, slow = 0, fast = 0;
  function tune(dt) {
    if (POSTER || dt <= 0 || dt > 0.25) return;
    if (dt > 1 / 46) { slow += dt; fast = 0; } else if (dt < 1 / 57) { fast += dt; slow = Math.max(0, slow - dt); }
    if (slow > 1.2 && prNow > 0.8) { prNow = Math.max(0.8, prNow - 0.15); slow = 0; applyPr(); }
    else if (fast > 5 && prNow < prMax) { prNow = Math.min(prMax, prNow + 0.1); fast = 0; applyPr(); }
  }
  function applyPr() { renderer.setPixelRatio(prNow); renderer.setSize(w, h, false); if (composer) { composer.setPixelRatio(prNow); composer.setSize(w, h); } }
  let w = 0, h = 0;
  function resize() {
    w = host.clientWidth; h = host.clientHeight; prMax = Math.min(devicePixelRatio, w < 760 ? 1.4 : 1.6); prNow = Math.min(prNow, prMax);
    renderer.setPixelRatio(prNow); renderer.setSize(w, h, false);
    if (composer) { composer.setPixelRatio(prNow); composer.setSize(w, h); }
    camera.aspect = w / h; camera.fov = w / h < 0.8 ? 50 : w / h < 1.2 ? 40 : 34;
    // frame the car away from the words: to the right on wide screens, up on phones
    const stacked = matchMedia("(max-width:900px),(orientation:portrait) and (max-width:1200px)").matches;
    if (!stacked && w / h > 1.05) { const s = Math.round(w * 0.4); camera.aspect = (w + s) / h; camera.setViewOffset(w + s, h, 0, 0, w, h); }
    else if (stacked) { const s = Math.round(h * 0.34); camera.fov = (2 * Math.atan(Math.tan((camera.fov * Math.PI) / 360) * (h + s) / h) * 180) / Math.PI; camera.aspect = w / (h + s); camera.setViewOffset(w, h + s, 0, s, w, h); }
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host); resize();

  let target = 0, p = 0, vel = 0, mx = 0, my = 0, tmx = 0, tmy = 0, curStep = -1, intro = 0, lastZ = 15;
  const onScroll = () => { const r = section.getBoundingClientRect(); target = THREE.MathUtils.clamp(-r.top / (section.offsetHeight - innerHeight), 0, 1); };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  addEventListener("pointermove", (e) => { tmx = e.clientX / innerWidth - 0.5; tmy = e.clientY / innerHeight - 0.5; }, { passive: true });
  const tp = new THREE.Vector3(), tt = new THREE.Vector3();
  const narrowK = () => (camera.aspect < 0.8 ? 1.22 : 1);
  const S = 0.32;
  const landZ = (prog) => (prog <= 0 ? -9 : prog >= 1 ? zMax + 0.4 : zMin + (prog * (1 + S) - S) * (zMax - zMin));

  function frame(dt, t) {
    intro = Math.min(1, intro + dt / 1.6);
    // critically damped follow: no snapping, no overshoot
    if (reduce) p = target; else { const k = 4.4, steps = Math.max(1, Math.ceil(dt / (1 / 120))), d = Math.min(dt, 1 / 20) / steps; for (let i = 0; i < steps; i++) { const a = k * k * (target - p) - 2 * k * vel; vel += a * d; p += vel * d; } }
    tune(dt);
    garage.update(dt, t);
    // car drives in: z 15 → 0
    const drive = easeIO(seg(p, 0.02, 0.25));
    const z = THREE.MathUtils.lerp(15, 0, drive);
    carG.position.z = z; U.uOff.value = z;
    const dz = lastZ - z; lastZ = z; wheels.forEach((wh) => (wh.rotation.x -= dz / 0.34));
    const moving = 1 - seg(p, 0.22, 0.27);
    head.intensity = 9 * moving; tail.intensity = 0.8 * moving + 0.25;
    if (lights.tail) { lights.tail.emissiveIntensity = 0.5 + 1.6 * moving; lights.head.emissiveIntensity = 1.8 * moving; }
    // camera
    const u = toU(p); posCurve.getPoint(u, tp); tgtCurve.getPoint(u, tt);
    if (p < 0.27) { const f = 1 - smooth(seg(p, 0.17, 0.27)); tt.z = THREE.MathUtils.lerp(tt.z, z + 0.2, f); tt.x = THREE.MathUtils.lerp(tt.x, 0, f); tt.y = THREE.MathUtils.lerp(tt.y, 0.9, 0.5 * f); }
    const nk = narrowK();
    mx += (tmx - mx) * Math.min(1, dt * 2.5); my += (tmy - my) * Math.min(1, dt * 2.5);
    if (nk !== 1) { tp.sub(tt).multiplyScalar(nk).add(tt); if (p >= 0.24) { tp.x = THREE.MathUtils.clamp(tp.x, -6.3, 6.3); tp.z = THREE.MathUtils.clamp(tp.z, -7.4, 2.6); } }
    camera.position.set(tp.x + mx * 0.35, tp.y + (reduce ? 0 : Math.sin(t * 0.5) * 0.035) - my * 0.16, tp.z);
    camera.lookAt(tt);
    // film sheets: float in, then drape on nose → tail; the paint changes where they land
    if (clear) {
      const cr = smooth(seg(p, 0.23, 0.295)), cp = seg(p, 0.31, 0.44);
      const kr = smooth(seg(p, 0.445, 0.49)), kp = seg(p, 0.49, 0.58);
      clear.mesh.visible = cr > 0 && cp < 1; colour.mesh.visible = kr > 0 && kp < 1;
      clear.U.uRise.value = cr; clear.U.uProg.value = cp; clear.U.uT.value = t;
      colour.U.uRise.value = kr; colour.U.uProg.value = kp; colour.U.uT.value = t + 2;
      U.uA.value = landZ(cp); U.uOnA.value = cp > 0 && cp < 1 ? 1 : 0;
      U.uB.value = landZ(kp); U.uOnB.value = kp > 0 && kp < 1 ? 1 : 0;
    }
    glass.opacity = THREE.MathUtils.lerp(0.35, 0.9, seg(p, 0.66, 0.73));
    if (edges) { const e = seg(p, 0.77, 0.83) * (1 - seg(p, 0.92, 0.97)); edges.userData.mat.opacity = e; edges.visible = e > 0.001; }
    scene.environmentIntensity = 0.15 + 0.85 * ease(intro);
    // copy + meters
    const step = steps.reduce((acc, s, i) => (p >= +s.dataset.from ? i : acc), 0);
    if (step !== curStep) { curStep = step; steps.forEach((s, i) => s.classList.toggle("is-on", i === step)); if (count) count.textContent = `0${step + 1} / 0${steps.length}`; }
    if (rail) rail.style.transform = `scaleY(${p.toFixed(4)})`;
    const prot = seg(p, 0.27, 0.97);
    if (pct) pct.textContent = Math.round(prot * 100) + "%";
    if (pbar) pbar.style.width = (prot * 100).toFixed(2) + "%";
    if (composer) { finish.uniforms.uT.value = t; composer.render(dt); } else renderer.render(scene, camera);
  }
  if (POSTER) { target = p = Number(new URLSearchParams(location.search).get("p") || 0); window.__frame = frame; window.__setP = (v) => { target = p = v; vel = 0; }; window.__story = { scene, camera, sheets: () => [clear, colour], pick: (x, y) => { const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(x, y), camera); return rc.intersectObjects(scene.children, true).slice(0, 4).map((h) => [h.object.type, h.object.geometry.type, h.object.material.type, h.object.material.color && h.object.material.color.getHexString(), h.point.toArray().map((v) => v.toFixed(1)).join(",")].join(" ")); } }; let n = 0; const loop = () => { frame(0.016, 1 + n * 0.016); if (loaded && ++n === 6) window.__posterReady = true; if (n < 8) requestAnimationFrame(loop); }; loop(); return; }
  runWhenVisible(host, frame);
}

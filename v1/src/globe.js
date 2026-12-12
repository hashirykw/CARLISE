// Markets globe: dotted land, glowing routes from Qingyuan, pins with HTML labels.
import * as THREE from "three";
import { reduce, lowPower, POSTER, makeRenderer, runWhenVisible } from "./common.js";
import LAND from "./globe-land.json";

const D2R = Math.PI / 180;
const toV = (lat, lng, r = 1) => new THREE.Vector3(Math.cos(lat * D2R) * Math.cos(lng * D2R), Math.sin(lat * D2R), -Math.cos(lat * D2R) * Math.sin(lng * D2R)).multiplyScalar(r);

export function globe(host) {
  const pins = JSON.parse(host.dataset.pins || "[]");
  const box = host.closest(".gb--map") || host;
  const small = innerWidth < 760 || lowPower;
  const renderer = makeRenderer(host, { alpha: true });
  renderer.setClearColor(0x08080a, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 4.4);
  const world = new THREE.Group(); world.rotation.order = "XYZ"; scene.add(world);

  // body: deep charcoal with a soft rim, plus a faint red atmosphere
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.995, 64, 48), new THREE.ShaderMaterial({
    uniforms: {},
    vertexShader: "varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "varying vec3 vN, vV; void main(){ float f = 1.0 - max(dot(vN, vV), 0.0); vec3 c = mix(vec3(0.035,0.036,0.045), vec3(0.16,0.16,0.19), pow(f, 2.6)); gl_FragColor = vec4(c, 1.0); }",
  }));
  world.add(body);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.16, 64, 48), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "varying vec3 vN, vV; void main(){ float f = pow(max(0.0, dot(vN, vV)), 3.2); gl_FragColor = vec4(vec3(0.78,0.09,0.15) * f * 0.55, 1.0); }",
  }));
  scene.add(halo);

  // land: one instanced dot per point, thinned towards the poles so density stays even
  const pts = [];
  for (let i = 0; i < LAND.length; i += 2) { const lat = LAND[i], lng = LAND[i + 1]; if (Math.random() > Math.cos(lat * D2R) * (small ? 0.75 : 1)) continue; pts.push(toV(lat, lng, 1.002)); }
  const dotG = new THREE.CircleGeometry(small ? 0.0085 : 0.0072, 8);
  const dots = new THREE.InstancedMesh(dotG, new THREE.MeshBasicMaterial({ color: 0x7c7e88 }), pts.length);
  const o = new THREE.Object3D();
  pts.forEach((p, i) => { o.position.copy(p); o.lookAt(p.clone().multiplyScalar(2)); o.updateMatrix(); dots.setMatrixAt(i, o.matrix); });
  world.add(dots);

  // routes: great-circle arcs that lift off the surface, drawn in with a travelling light
  const hq = pins.find((p) => p.id === "hq");
  const A = toV(hq.lat, hq.lng);
  const routeMat = (delay) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uDraw: { value: 0 }, uHot: { value: 0 }, uDelay: { value: delay } },
    vertexShader: "varying float vU; void main(){ vU = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: "varying float vU; uniform float uT, uDraw, uHot, uDelay; void main(){ if (vU > uDraw) discard; float pulse = exp(-pow((fract(uT * 0.32 - uDelay) - vU) * 9.0, 2.0)); vec3 c = vec3(0.86,0.1,0.17) * (0.55 + uHot * 0.6) + vec3(1.0,0.75,0.78) * pulse * 1.1; gl_FragColor = vec4(c, 1.0); }",
  });
  const routes = [];
  pins.filter((p) => p.id !== "hq").forEach((p, i) => {
    const B = toV(p.lat, p.lng), ang = A.angleTo(B), lift = 0.06 + ang * 0.22, pts = [];
    for (let k = 0; k <= 64; k++) { const t = k / 64;  pts.push(new THREE.Vector3().copy(A).multiplyScalar(Math.sin((1 - t) * ang) / Math.sin(ang)).add(B.clone().multiplyScalar(Math.sin(t * ang) / Math.sin(ang))).multiplyScalar(1 + lift * Math.sin(Math.PI * t))); }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, small ? 0.006 : 0.0045, 6), routeMat(i * 0.17));
    world.add(tube); routes.push({ id: p.id, mat: tube.material });
  });

  // pins: bright dot, pulsing ring, HTML label
  const ringG = new THREE.RingGeometry(0.022, 0.03, 32), pinG = new THREE.CircleGeometry(0.016, 20);
  const labels = [];
  const layer = document.createElement("div"); layer.className = "gl-labels"; host.appendChild(layer);
  pins.forEach((p) => {
    const isHQ = p.id === "hq", pos = toV(p.lat, p.lng, 1.004);
    const g = new THREE.Group(); g.position.copy(pos); g.lookAt(pos.clone().multiplyScalar(2)); world.add(g);
    const dot = new THREE.Mesh(pinG, new THREE.MeshBasicMaterial({ color: isHQ ? new THREE.Color(0xff2a3f).multiplyScalar(1.4) : 0xffffff })); if (isHQ) dot.scale.setScalar(1.5); g.add(dot);
    const ring = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: isHQ ? 0xff2a3f : 0xffffff, transparent: true, depthWrite: false })); g.add(ring);
    const el = document.createElement("span"); el.className = "gl-label" + (isHQ ? " gl-label--hq" : "") + (["ruh", "nbo"].includes(p.id) ? " gl-label--l" : ""); el.dataset.pin = p.id; el.textContent = p.name; layer.appendChild(el);
    el.addEventListener("mouseenter", () => focus(p));
    labels.push({ p, pos, ring, el, isHQ, phase: Math.random() });
  });

  // orientation: start over the Middle East to China, drag to spin, legend hover turns to the pin
  const face = (lat, lng) => ({ y: -Math.PI / 2 - lng * D2R, x: lat * D2R });
  let rot = face(24, 82), tgt = { ...rot }, vel = 0, drag = null, idle = 0, draw = reduce ? 1 : 0;
  function focus(p) { const f = face(p.lat, p.lng); let dy = f.y - rot.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); tgt = { y: rot.y + dy, x: f.x * 0.8 }; idle = 0; }
  box.querySelectorAll("[data-legend] [data-pin], [data-pin]").forEach((li) => li.addEventListener("mouseenter", () => { const p = pins.find((q) => q.id === li.dataset.pin); if (p) focus(p); }));
  const cv = renderer.domElement; cv.style.touchAction = "pan-y"; cv.style.cursor = "grab";
  cv.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, ry: tgt.y, rx: tgt.x }; cv.setPointerCapture(e.pointerId); cv.style.cursor = "grabbing"; });
  cv.addEventListener("pointermove", (e) => { if (!drag) return; tgt.y = drag.ry + (e.clientX - drag.x) * 0.006; tgt.x = THREE.MathUtils.clamp(drag.rx + (e.clientY - drag.y) * 0.004, -0.6, 0.9); idle = 0; });
  const end = () => { drag = null; cv.style.cursor = "grab"; };
  cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
  const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { box.classList.add("in"); io.disconnect(); } }, { threshold: 0.35 }); io.observe(host);

  let w = 0, h = 0;
  function resize() { w = host.clientWidth; h = host.clientHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.position.z = w / h < 1 ? 4.4 / Math.max(0.62, w / h) : 4.2; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(host); resize();
  host.classList.add("is-live");

  const v = new THREE.Vector3(), n = new THREE.Vector3(), camDir = new THREE.Vector3();
  function frame(dt, t) {
    idle += dt;
    if (!drag && idle > 3 && !reduce) tgt.y += dt * 0.06;                 // slow drift after a pause
    rot.y += (tgt.y - rot.y) * Math.min(1, dt * 3.2); rot.x += (tgt.x - rot.x) * Math.min(1, dt * 3.2);
    world.rotation.set(rot.x, rot.y, 0);
    if (box.classList.contains("in")) draw = Math.min(1, draw + dt * 0.55);
    routes.forEach((r, i) => { r.mat.uniforms.uT.value = t; r.mat.uniforms.uDraw.value = THREE.MathUtils.clamp(draw * 1.6 - i * 0.1, 0, 1); r.mat.uniforms.uHot.value += ((box.querySelector(`.gl-label[data-pin="${r.id}"].is-hot`) ? 1 : 0) - r.mat.uniforms.uHot.value) * Math.min(1, dt * 6); });
    world.updateMatrixWorld(); camDir.copy(camera.position).normalize();
    labels.forEach((L) => {
      const s = 1 + ((t * 0.6 + L.phase) % 1) * (L.isHQ ? 2.6 : 1.8); L.ring.scale.setScalar(s); L.ring.material.opacity = (1 - ((t * 0.6 + L.phase) % 1)) * (L.el.classList.contains("is-hot") ? 1 : 0.7);
      v.copy(L.pos).applyMatrix4(world.matrixWorld); n.copy(v).normalize();
      const facing = n.dot(camDir);
      v.project(camera);
      L.el.style.transform = `translate(${((v.x * 0.5 + 0.5) * w).toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * h).toFixed(1)}px)`;
      L.el.style.opacity = THREE.MathUtils.clamp((facing - 0.18) * 5, 0, 1);
    });
    renderer.render(scene, camera);
  }
  if (POSTER) { box.classList.add("in"); draw = 1; frame(0.016, 1); window.__globeFrame = frame; return; }
  runWhenVisible(host, frame);
}

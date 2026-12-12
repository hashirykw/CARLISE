// Carlise 3D — hero roll studio + exploded PPF layers.
// Bundled to js/hero.min.js with esbuild (see README).
import * as THREE from "three";

import { reduce, lowPower, POSTER, lin, clamp, ease, studioEnv, radialTex, makeRenderer, runWhenVisible } from "./common.js";

/* =========================================================
   HERO: floating colour roll on the Carlise podium
   ========================================================= */
function hero(stage) {
  const swatches = [...document.querySelectorAll(".swatches .swatch")];
  const colors = swatches.map((b) => ({ id: b.dataset.id, hex: b.dataset.hex, metal: +b.dataset.metal, rough: +b.dataset.rough, iri: b.hasAttribute("data-iri") }));
  if (!colors.length) colors.push({ id: "ferrari-red", hex: "#B3121C", metal: 0.05, rough: 0.16, iri: false });

  const renderer = makeRenderer(stage);
  const scene = new THREE.Scene();
  const envTex = studioEnv(renderer);
  scene.environment = envTex;

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  const target = new THREE.Vector3(0, 0.95, 0);

  // lights (env does most of the work)
  const spot = new THREE.SpotLight(0xffffff, 0, 14, 0.42, 0.85, 1.4); spot.position.set(0, 7, 1.2); spot.target.position.set(0, 0.2, 0); scene.add(spot, spot.target);
  const rim = new THREE.PointLight(0xc71024, 0, 8, 1.6); rim.position.set(-2.4, 1.6, -1.8); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffffff, 0); fill.position.set(-2.5, 3, 5); scene.add(fill);

  /* podium */
  const podium = new THREE.Group(); scene.add(podium);
  const sideCanvas = document.createElement("canvas"); sideCanvas.width = 4096; sideCanvas.height = 256;
  const sg = sideCanvas.getContext("2d");
  const paintSide = (img) => {
    const grd = sg.createLinearGradient(0, 0, 0, 256); grd.addColorStop(0, "#1c1c1f"); grd.addColorStop(0.5, "#0b0b0c"); grd.addColorStop(1, "#050505");
    sg.fillStyle = grd; sg.fillRect(0, 0, 4096, 256);
    sg.fillStyle = "rgba(199,16,36,.9)"; sg.fillRect(0, 6, 4096, 3);
    if (img) { const h = 132, w = (img.width / img.height) * h; for (let i = 0; i <= 3; i++) sg.drawImage(img, i * 4096 / 3 - w / 2, 70, w, h); }
    sideTex.needsUpdate = true;
  };
  const sideTex = new THREE.CanvasTexture(sideCanvas); sideTex.colorSpace = THREE.SRGBColorSpace; sideTex.anisotropy = 8;
  paintSide(null);
  const logo = new Image(); logo.onload = () => paintSide(logo); logo.src = "../img/logo-lockup-dark.png";
  const sideMat = new THREE.MeshPhysicalMaterial({ map: sideTex, roughness: 0.32, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12 });
  const topMat = new THREE.MeshPhysicalMaterial({ color: 0x0a0a0b, roughness: 0.22, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.06 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.33, 0.36, 160, 1, false), [sideMat, topMat, topMat]);
  base.position.y = 0.18; podium.add(base);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(1.265, 0.007, 8, 200), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff2a3f).multiplyScalar(1.6) }));
  lip.rotation.x = Math.PI / 2; lip.position.y = 0.362; podium.add(lip);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), new THREE.MeshBasicMaterial({ map: radialTex([[0, "rgba(0,0,0,.85)"], [0.5, "rgba(0,0,0,.35)"], [1, "rgba(0,0,0,0)"]]), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.363; podium.add(shadow);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: radialTex([[0, "rgba(255,60,80,.55)"], [0.45, "rgba(199,16,36,.18)"], [1, "rgba(199,16,36,0)"]]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = 0.364; podium.add(glow);

  // floor pool of light
  const floorMat = new THREE.MeshBasicMaterial({ map: radialTex([[0, "rgba(255,255,255,.10)"], [0.35, "rgba(255,255,255,.035)"], [1, "rgba(255,255,255,0)"]]), transparent: true, depthWrite: false });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.001; scene.add(floor);
  const floorShadow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ map: radialTex([[0, "rgba(0,0,0,.7)"], [0.55, "rgba(0,0,0,.25)"], [1, "rgba(0,0,0,0)"]]), transparent: true, depthWrite: false }));
  floorShadow.rotation.x = -Math.PI / 2; floorShadow.position.y = 0.002; scene.add(floorShadow);

  // volumetric spotlight cone
  const coneMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uO: { value: 0 } },
    vertexShader: `varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = uv.y; vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float uO; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(abs(dot(vN,vV)),2.2); float a = smoothstep(0.0,1.0,vY)*f*uO; gl_FragColor = vec4(vec3(1.0,.97,.94)*a, a); }`,
  });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 1.55, 5.6, 64, 1, true), coneMat);
  cone.position.y = 3.1; scene.add(cone);

  /* roll */
  const R = 0.4, H = 2.15, r0 = 0.12;
  const roll = new THREE.Group(); const pivot = new THREE.Group(); pivot.add(roll); scene.add(pivot);
  const filmMat = new THREE.MeshPhysicalMaterial({ color: lin(colors[0].hex), metalness: colors[0].metal, roughness: colors[0].rough, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.7, iridescenceIOR: 1.8, iridescenceThicknessMinimum: 220, iridescenceThicknessMaximum: 820, side: THREE.DoubleSide });
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 128, 1, true), filmMat); roll.add(outer);
  // end caps: concentric film layers
  const capC = document.createElement("canvas"); capC.width = capC.height = 512; const cg = capC.getContext("2d");
  cg.fillStyle = "#fff"; cg.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { const rr = 256 * (r0 / R) + (256 - 256 * (r0 / R)) * (i / 70); cg.strokeStyle = `rgba(0,0,0,${0.08 + (i % 3) * 0.05})`; cg.lineWidth = 1.2; cg.beginPath(); cg.arc(256, 256, rr, 0, 7); cg.stroke(); }
  const capTex = new THREE.CanvasTexture(capC);
  const capMat = new THREE.MeshPhysicalMaterial({ color: lin(colors[0].hex).multiplyScalar(0.7), map: capTex, roughness: 0.35, metalness: 0.1, clearcoat: 0.6 });
  [H / 2, -H / 2].forEach((y, k) => { const cap = new THREE.Mesh(new THREE.RingGeometry(r0, R, 96, 1), capMat); cap.rotation.x = k ? Math.PI / 2 : -Math.PI / 2; cap.position.y = y; roll.add(cap); });
  const coreMat = new THREE.MeshStandardMaterial({ color: 0x2b2a28, roughness: 0.85, side: THREE.DoubleSide });
  const core = new THREE.Mesh(new THREE.CylinderGeometry(r0, r0, H + 0.03, 48, 1, true), coreMat); roll.add(core);
  const coreRing = new THREE.Mesh(new THREE.RingGeometry(r0 - 0.018, r0, 48), new THREE.MeshStandardMaterial({ color: 0x8a8378, roughness: 0.9, side: THREE.DoubleSide }));
  coreRing.rotation.x = -Math.PI / 2; coreRing.position.y = H / 2 + 0.015; roll.add(coreRing);
  const coreRing2 = coreRing.clone(); coreRing2.position.y = -H / 2 - 0.015; roll.add(coreRing2);

  // peeling film tail (unwinding spiral ribbon)
  const SEG = 48, tailGeo = new THREE.BufferGeometry();
  const tailPos = new Float32Array((SEG + 1) * 2 * 3), tailUv = new Float32Array((SEG + 1) * 2 * 2), idx = [];
  for (let i = 0; i < SEG; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  tailGeo.setIndex(idx); tailGeo.setAttribute("position", new THREE.BufferAttribute(tailPos, 3)); tailGeo.setAttribute("uv", new THREE.BufferAttribute(tailUv, 2));
  const tailH = H * 0.985;
  function shapeTail(t) {
    const phi0 = 0.2, L = 0.95;
    for (let i = 0; i <= SEG; i++) {
      const v = i / SEG, s = v * L;
      const k = 1.9 - 0.9 * v + Math.sin(t * 1.3 + v * 3.0) * 0.08 * v;
      const ang = phi0 + s * k * 1.2;
      const rad = R + 0.002 + s * s * 0.42 + Math.sin(t * 1.7 + v * 5) * 0.012 * v;
      const x = Math.cos(ang) * rad, z = Math.sin(ang) * rad;
      const droop = -v * v * 0.16;
      tailPos.set([x, -tailH / 2 + droop, z, x, tailH / 2 + droop * 0.6, z], i * 6);
      tailUv.set([v, 0, v, 1], i * 4);
    }
    tailGeo.attributes.position.needsUpdate = true; tailGeo.computeVertexNormals();
  }
  shapeTail(0);
  
  roll.rotation.z = -0.16; const ROLL_Y = 0.36 + 0.34 + H / 2;
  roll.position.y = ROLL_Y;

  /* colour state */
  const cur = { c: lin(colors[0].hex), m: colors[0].metal, r: colors[0].rough, i: colors[0].iri ? 1 : 0 };
  const to = { ...cur, c: cur.c.clone() }; let tFrom = null, tProg = 1, spinKick = 0;
  function setColor(id) {
    const c = colors.find((x) => x.id === id); if (!c) return;
    tFrom = { c: filmMat.color.clone(), m: filmMat.metalness, r: filmMat.roughness, i: filmMat.iridescence };
    to.c = lin(c.hex); to.m = c.metal; to.r = c.rough; to.i = c.iri ? 1 : 0; tProg = 0; spinKick = 3.2;
  }
  window.addEventListener("cl:color", (e) => setColor(e.detail));
  // the dial dispatches cl:color itself; arrows/swatches are handled in site.js

  /* interaction: drag to rotate with inertia */
  let yaw = -0.5, vel = 0.0, dragging = false, px = 0, mx = 0, my = 0, autoSpin = 0.28;
  const el = renderer.domElement;
  el.addEventListener("pointerdown", (e) => { dragging = true; px = e.clientX; el.setPointerCapture(e.pointerId); el.style.cursor = "grabbing"; });
  el.addEventListener("pointermove", (e) => { if (dragging) { const d = (e.clientX - px) / 120; vel = d / 0.016 * 0.12; yaw += d; px = e.clientX; } });
  const up = () => { dragging = false; el.style.cursor = "grab"; };
  el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); el.style.cursor = "grab";
  addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });

  /* sizing */
  let w = 0, h = 0, compact = false;
  function resize() {
    w = stage.clientWidth; h = stage.clientHeight; if (!w || !h) return;
    compact = w < 1060;
    renderer.setPixelRatio(Math.min(devicePixelRatio, w < 760 ? 1.6 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // fit the roll + podium height into view
    const tn = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const needH = compact ? 3.7 : 5.0, needW = 3.3;
    camera.userData.dist = Math.max(needH / 2 / tn, needW / 2 / (tn * camera.aspect));
    target.y = compact ? 1.45 : 1.55;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage); resize();

  /* intro: darkness to spotlight */
  let intro = POSTER ? 1 : 0;
  const light = (k) => {
    const e = ease(k); spot.intensity = 32 * e; rim.intensity = 7 * e; fill.intensity = 1.1 * e;
    scene.environmentIntensity = 0.08 + 0.92 * e; coneMat.uniforms.uO.value = (document.documentElement.dataset.theme === "light" ? 0.05 : 0.16) * e;
    glow.material.opacity = e; lip.material.color.setRGB(1.0 * 1.6 * e + 0.05, 0.16 * 1.6 * e, 0.25 * 1.6 * e);
  };
  function themeTune() {
    const L = document.documentElement.dataset.theme === "light";
    floorMat.map = radialTex(L ? [[0, "rgba(255,255,255,.65)"], [0.4, "rgba(255,255,255,.2)"], [1, "rgba(255,255,255,0)"]] : [[0, "rgba(255,255,255,.10)"], [0.35, "rgba(255,255,255,.035)"], [1, "rgba(255,255,255,0)"]]);
    floorShadow.material.opacity = L ? 0.55 : 1; light(Math.min(1, intro));
  }
  window.addEventListener("cl:theme", themeTune); themeTune();

  let t0 = 0;
  function frame(dt, t) {
    if (intro < 1) { intro = Math.min(1, intro + dt / 2.2); light(intro); }
    // colour tween
    if (tProg < 1 && tFrom) {
      tProg = Math.min(1, tProg + dt / 0.9); const k = ease(tProg);
      filmMat.color.copy(tFrom.c).lerp(to.c, k); filmMat.metalness = THREE.MathUtils.lerp(tFrom.m, to.m, k);
      filmMat.roughness = THREE.MathUtils.lerp(tFrom.r, to.r, k); filmMat.iridescence = THREE.MathUtils.lerp(tFrom.i, to.i, k);
      capMat.color.copy(filmMat.color).multiplyScalar(0.7);
    }
    // rotation
    if (!dragging) { vel *= Math.pow(0.04, dt); yaw += (autoSpin + vel + spinKick) * dt; }
    spinKick *= Math.pow(0.06, dt);
    pivot.rotation.y = yaw;
    const bob = reduce ? 0 : Math.sin(t * 1.1) * 0.05;
    roll.position.y = ROLL_Y + bob;
    shadow.scale.setScalar(1 - bob * 1.2); shadow.material.opacity = 0.9 - bob * 2;
    // camera parallax
    const d = camera.userData.dist || 9;
    camera.position.set(Math.sin(mx * 0.35) * d * 0.12, target.y + 0.35 - my * 0.25, d);
    camera.lookAt(target.x, target.y, target.z);
    renderer.render(scene, camera);
  }

  if (POSTER) {
    yaw = -0.62; autoSpin = 0; light(1); let n = 0;
    const loop = () => { yaw = -0.62; frame(0, 0.8); if (++n === 40) window.__posterReady = true; if (n < 400) requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    return;
  }
  runWhenVisible(stage, frame);
  requestAnimationFrame(() => stage.classList.add("is-live"));
}

/* =========================================================
   LAYERS: exploded PPF stack
   ========================================================= */
function layers(host) {
  const list = document.getElementById("layer-list");
  const items = list ? [...list.querySelectorAll("li")] : [];
  const renderer = makeRenderer(host);
  const scene = new THREE.Scene();
  scene.environment = studioEnv(renderer, true);
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);

  const W = 4.2, D = 2.7;
  const mk = (thick, mat) => { const g = new THREE.BoxGeometry(W, thick, D, 1, 1, 1); const m = new THREE.Mesh(g, mat); return m; };

  // liner print texture
  const lc = document.createElement("canvas"); lc.width = 1024; lc.height = 683; const lg = lc.getContext("2d");
  lg.fillStyle = "#f3f3f4"; lg.fillRect(0, 0, 1024, 683);
  const linerTex = new THREE.CanvasTexture(lc); linerTex.colorSpace = THREE.SRGBColorSpace; linerTex.anisotropy = 8;
  const lw = new Image(); lw.onload = () => { lg.globalAlpha = 0.32; for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) { const w = 200, h = (lw.height / lw.width) * w; lg.drawImage(lw, 40 + x * 340 + (y % 2) * 120, 40 + y * 130, w, h); } linerTex.needsUpdate = true; }; lw.src = "../img/logo-word-light.png";
  // adhesive air-release channels
  const ac = document.createElement("canvas"); ac.width = ac.height = 512; const ag = ac.getContext("2d");
  ag.fillStyle = "#ffffff"; ag.fillRect(0, 0, 512, 512); ag.strokeStyle = "rgba(0,0,0,.18)"; ag.lineWidth = 2;
  for (let i = -512; i < 1024; i += 24) { ag.beginPath(); ag.moveTo(i, 0); ag.lineTo(i + 512, 512); ag.stroke(); ag.beginPath(); ag.moveTo(i + 512, 0); ag.lineTo(i, 512); ag.stroke(); }
  const adhTex = new THREE.CanvasTexture(ac); adhTex.wrapS = adhTex.wrapT = THREE.RepeatWrapping; adhTex.repeat.set(3, 2);

  const mats = [
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, thickness: 0.08, roughness: 0.03, ior: 1.5, iridescence: 0.55, iridescenceIOR: 1.4, iridescenceThicknessMinimum: 200, iridescenceThicknessMaximum: 500, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true }),
    new THREE.MeshPhysicalMaterial({ color: 0xe9f1f6, transmission: 0.96, thickness: 0.35, roughness: 0.06, ior: 1.52, attenuationColor: new THREE.Color(0xc9dde8), attenuationDistance: 1.2, transparent: true }),
    new THREE.MeshPhysicalMaterial({ color: 0xf2efe6, map: adhTex, transmission: 0.55, thickness: 0.1, roughness: 0.55, transparent: true }),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: linerTex, roughness: 0.42, clearcoat: 0.4 }),
  ];
  const thick = [0.05, 0.16, 0.05, 0.06];
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xc71024, transparent: true, opacity: 0.0 });
  const stack = new THREE.Group(); scene.add(stack);
  const slabs = thick.map((t, i) => {
    const m = mk(t, mats[i]); m.userData.i = i;
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), edgeMat.clone()); m.add(edges); m.userData.edges = edges;
    stack.add(m); return m;
  });
  // paint panel under the stack
  const paint = new THREE.Mesh(new THREE.BoxGeometry(W * 1.08, 0.12, D * 1.08), new THREE.MeshPhysicalMaterial({ color: 0xa80f1b, metalness: 0.3, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 }));
  scene.add(paint);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 6.5), new THREE.MeshBasicMaterial({ map: radialTex([[0, "rgba(0,0,0,.6)"], [1, "rgba(0,0,0,0)"]]), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; scene.add(sh);
  const key = new THREE.DirectionalLight(0xffffff, 1.2); key.position.set(3, 6, 4); scene.add(key);
  const red = new THREE.PointLight(0xc71024, 6, 10, 1.5); red.position.set(-3, 1, -2); scene.add(red);

  let w = 0, h = 0;
  function resize() { w = host.clientWidth; h = host.clientHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(host); resize();

  let active = -1, explode = 0.3, mx = 0, my = 0;
  const setActive = (i) => { active = i; items.forEach((li, j) => li.classList.toggle("is-on", j === i)); };
  items.forEach((li, i) => { li.addEventListener("mouseenter", () => setActive(i)); li.addEventListener("focus", () => setActive(i)); li.addEventListener("click", () => setActive(active === i ? -1 : i)); li.tabIndex = 0; });
  list?.addEventListener("mouseleave", () => setActive(-1));
  const ray = new THREE.Raycaster(), p = new THREE.Vector2();
  renderer.domElement.addEventListener("pointermove", (e) => {
    const r = renderer.domElement.getBoundingClientRect(); p.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    mx = p.x; my = p.y; ray.setFromCamera(p, camera); const hit = ray.intersectObjects(slabs, false)[0]; setActive(hit ? hit.object.userData.i : -1);
  });
  renderer.domElement.addEventListener("pointerleave", () => setActive(-1));

  const onScroll = () => { const r = host.getBoundingClientRect(); explode = clamp(1 - (r.top + r.height * 0.3) / innerHeight, 0, 1); };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  const lift = slabs.map(() => 0); let ex = explode;
  function frame(dt, t) {
    ex += ((reduce ? 1 : explode) - ex) * Math.min(1, dt * 4);
    let y = 0.2;
    paint.position.y = 0.06;
    for (let i = slabs.length - 1; i >= 0; i--) {
      const s = slabs[i]; lift[i] += ((active === i ? 1 : 0) - lift[i]) * Math.min(1, dt * 6);
      y += thick[i] / 2 + 0.05 + ex * 0.42;
      s.position.set(lift[i] * 0.55, y + lift[i] * 0.12, lift[i] * 0.25);
      s.userData.edges.material.opacity = lift[i] * 0.9;
      y += thick[i] / 2;
    }
    stack.position.y = 0.12;
    const yawB = -0.62 + (reduce ? 0 : Math.sin(t * 0.25) * 0.12) + mx * 0.12;
    scene.rotation.y = yawB;
    const far = camera.aspect < 0.9 ? 1.75 : camera.aspect < 1.4 ? 1.32 : 1.12;
    camera.position.set(0, (4.2 + my * 0.3 + (1 - ex) * -0.6) * far, 6.6 * far);
    camera.lookAt(0, 0.75 + ex * 0.45, 0);
    renderer.render(scene, camera);
  }
  if (POSTER) { let n = 0; const loop = () => { ex = explode = 1; frame(0, 0); if (++n === 30) window.__posterReady = true; if (n < 300) requestAnimationFrame(loop); }; requestAnimationFrame(loop); return; }
  runWhenVisible(host, frame);
  requestAnimationFrame(() => host.classList.add("is-live"));
}


/* =========================================================
   FORGE HERO: photo cards flying out of the dark toward you
   ========================================================= */
function cardTunnel(host, custom) {
  const IMGS = custom || ["car-red-profile", "car-headlight", "car-nardo-rear", "car-purple-wheel", "car-chameleon", "car-topdown", "roll-ferrari-red", "tint-windows", "ppf-install", "roll-chameleon", "swatch-books", "roll-sapphire-blue", "arch-tower", "roll-champagne-gold", "colour-wall", "hero-trio"];
  const small = innerWidth < 760;
  const CL = host.dataset.clear ? host.dataset.clear.split(",").map(Number) : (small ? [0.8, -0.12, 0.66] : [0.42, -0.12, 0.66]);
  const renderer = makeRenderer(host);
  renderer.toneMapping = THREE.NoToneMapping;
  const _c = new THREE.Vector3(); let TR = null;
  const textEls = [...(host.parentElement?.children || [])].filter((e) => e !== host && !e.classList.contains("outline") && !e.classList.contains("cine-3d") && e.offsetHeight);
  const measure = () => { const h = host.getBoundingClientRect(); if (!textEls.length || !h.width) return; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; textEls.forEach((e) => { [...e.querySelectorAll("h1,h2,p,a,.crumbs,.lead")].concat(e.matches("h1,h2,p,nav,.crumbs,.lead,.hero-cta") ? [e] : []).forEach((t) => { const r = t.getBoundingClientRect(); if (!r.width) return; x0 = Math.min(x0, r.left); x1 = Math.max(x1, r.right); y0 = Math.min(y0, r.top); y1 = Math.max(y1, r.bottom); }); }); if (x1 < x0) return; const pad = 14; TR = [((x0 - pad - h.left) / h.width) * 2 - 1, ((x1 + pad - h.left) / h.width) * 2 - 1, -(((y1 + pad - h.top) / h.height) * 2 - 1), -(((y0 - pad - h.top) / h.height) * 2 - 1)]; };
  measure(); addEventListener("resize", measure); document.fonts?.ready.then(measure); setTimeout(measure, 1500);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 120);
  const loader = new THREE.TextureLoader();
  const FAR = 46, NEAR = 1.2;

  const vs = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`;
  const fs = `uniform sampler2D map; uniform float uO, uA, uImgA, uR, uB; varying vec2 vUv;
    float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q,0.)) + min(max(q.x,q.y),0.) - r; }
    void main(){
      vec2 p = (vUv - .5) * vec2(uA, 1.);
      float d = sdBox(p, vec2(uA, 1.) * .5, uR);
      float aa = fwidth(d);
      float a = 1. - smoothstep(-aa, aa, d);
      // cover-fit the image inside the card
      vec2 uv = vUv; float ca = uA / uImgA;
      if (ca > 1.) uv.y = (uv.y - .5) / ca + .5; else uv.x = (uv.x - .5) * ca + .5;
      vec3 c = texture2D(map, uv).rgb;
      float edge = 1. - smoothstep(0., aa * 2.5, abs(d + .004));
      c = mix(c, vec3(.89,.15,.23), edge * uB);
      gl_FragColor = vec4(c, a * uO);
      #include <colorspace_fragment>
    }`;

  const cards = [];
  const N = small ? 13 : 22;
  const golden = 2.399963;
  for (let i = 0; i < N; i++) {
    const name = IMGS[i % IMGS.length];
    const portrait = /roll-|wheel|chameleon|tint|ppf|arch|swatch|colour-wall|kitty|booth|factory|puncture|steel|expo|iraq/.test(name);
    const asp = portrait ? 0.78 : 1.6;
    const h = portrait ? 1.55 : 1.05;
    const mat = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, extensions: { derivatives: true },
      uniforms: { map: { value: null }, uO: { value: 0 }, uA: { value: asp }, uImgA: { value: asp }, uR: { value: 0.045 }, uB: { value: 0 } } });
    loader.load(`../img/${name}.webp`, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; mat.uniforms.map.value = t; mat.uniforms.uImgA.value = t.image.width / t.image.height; });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(h * asp, h), mat);
    const ang = i * golden + 0.6, rad = (small ? 1.9 : 3.05) + (i % 3) * (small ? 0.32 : 0.6);
    m.userData = { ang, rad, z: -NEAR - (i / N) * (FAR - NEAR), spin: (Math.random() - 0.5) * 0.25, ry: (Math.random() - 0.5) * 0.4, border: i % 4 === 0 ? 1 : 0 };
    m.userData.drift = Math.random() * Math.PI * 2;
    scene.add(m); cards.push(m);
  }

  // red neon speed streaks
  const streakGeo = new THREE.BoxGeometry(0.012, 0.012, 3.2);
  const streaks = [];
  for (let i = 0; i < (small ? 26 : 46); i++) {
    const m = new THREE.Mesh(streakGeo, new THREE.MeshBasicMaterial({ color: i % 5 === 0 ? 0xffffff : 0xff2238, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    const a = Math.random() * Math.PI * 2, r = 1.2 + Math.random() * 5;
    m.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.62, -Math.random() * FAR);
    m.userData.v = 0.6 + Math.random() * 0.8; scene.add(m); streaks.push(m);
  }

  let w = 0, h = 0;
  function resize() { w = host.clientWidth; h = host.clientHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, w < 760 ? 1.5 : 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(host); resize();

  const _v = new THREE.Vector3();
  let mx = 0, my = 0, tmx = 0, tmy = 0, scrollBoost = 0, t0 = performance.now();
  addEventListener("pointermove", (e) => { tmx = e.clientX / innerWidth - 0.5; tmy = e.clientY / innerHeight - 0.5; }, { passive: true });
  addEventListener("deviceorientation", (e) => { if (e.gamma == null) return; tmx = Math.max(-0.5, Math.min(0.5, e.gamma / 60)); tmy = Math.max(-0.5, Math.min(0.5, (e.beta - 40) / 80)); }, { passive: true });
  const onScroll = () => { const r = host.getBoundingClientRect(); scrollBoost = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height))); };
  addEventListener("scroll", onScroll, { passive: true });

  function frame(dt, t) {
    const age = (performance.now() - t0) / 1000;
    const intro = reduce ? 0 : Math.max(0, 1 - age / 2.4);          // burst toward the viewer on load
    const speed = (reduce ? 0.4 : 2.1) + intro * intro * 26 + scrollBoost * 16;
    mx += (tmx - mx) * Math.min(1, dt * 3); my += (tmy - my) * Math.min(1, dt * 3);
    camera.position.set(mx * 0.9, -my * 0.55, 0);
    camera.rotation.set(my * 0.06, -mx * 0.1, mx * 0.03);
    for (const c of cards) {
      const u = c.userData;
      u.z += speed * dt;
      if (u.z > NEAR) { u.z -= FAR; u.ang += 1.3; }
      const sway = Math.sin(t * 0.4 + u.drift) * 0.12;
      c.position.set(Math.cos(u.ang + sway * 0.2) * u.rad, Math.sin(u.ang + sway * 0.2) * u.rad * (small ? 0.95 : 0.66), u.z);
      c.rotation.set(Math.sin(u.ang) * 0.12, u.ry - Math.cos(u.ang) * 0.35, u.spin + sway * 0.1);
      const fadeIn = THREE.MathUtils.smoothstep(-u.z, FAR * 0.42, FAR * 0.85);
      const fadeOut = THREE.MathUtils.smoothstep(u.z, -0.4, NEAR);
      // keep the headline clear: fade cards whose screen position crosses the text block
      c.updateMatrixWorld(); _v.setFromMatrixPosition(c.matrixWorld).project(camera);
      // the card's whole projected rectangle must stay clear of the text block
      if (!c.geometry.boundingBox) c.geometry.computeBoundingBox();
      const bb = c.geometry.boundingBox; let cx0 = 9, cx1 = -9, cy0 = 9, cy1 = -9;
      for (let k = 0; k < 4; k++) { _c.set(k & 1 ? bb.max.x : bb.min.x, k & 2 ? bb.max.y : bb.min.y, 0).applyMatrix4(c.matrixWorld).project(camera); cx0 = Math.min(cx0, _c.x); cx1 = Math.max(cx1, _c.x); cy0 = Math.min(cy0, _c.y); cy1 = Math.max(cy1, _c.y); }
      const sep = TR ? Math.max(TR[0] - cx1, cx0 - TR[1], TR[2] - cy1, cy0 - TR[3]) : 1;
      const clear = THREE.MathUtils.smoothstep(sep, 0, 0.12) * (Math.abs(_v.x) < 0.32 && _v.y > 0.68 ? 0.08 : 1);
      const o = (1 - fadeIn) * (1 - fadeOut) * clear;
      c.material.uniforms.uO.value = o * Math.min(1, age / 0.6);
      c.material.uniforms.uB.value = u.border * 0.9;
    }
    for (const s of streaks) {
      s.position.z += speed * s.userData.v * 2.4 * dt;
      if (s.position.z > 2) s.position.z -= FAR;
      const k = THREE.MathUtils.smoothstep(-s.position.z, FAR * 0.2, FAR) ;
      s.material.opacity = (1 - k) * (0.25 + intro * 0.6 + scrollBoost * 0.4);
      s.scale.z = 1 + intro * 3 + scrollBoost * 2.5;
    }
    renderer.render(scene, camera);
  }
  if (POSTER) { let n = 0; t0 = performance.now() - 5000; const loop = () => { frame(0.016, 3); if (++n === 40) window.__posterReady = true; requestAnimationFrame(loop); }; loop(); return; }
  runWhenVisible(host, frame);
  requestAnimationFrame(() => host.closest(".fhero")?.classList.add("is-3d"));
}

/* ---------- boot ---------- */
function boot() {
  const stage = document.getElementById("stage");
  const layerHost = document.getElementById("layers-stage");
  const want = POSTER ? new URLSearchParams(location.search).get("poster") : null;
  const globeHost = document.getElementById("globe");
  if (globeHost && !reduce && (!want || want === "globe")) {
    const go = () => import("./globe.js").then((m) => m.globe(globeHost)).catch(() => {});
    if (POSTER) go(); else new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); go(); } }, { rootMargin: "400px" }).observe(globeHost);
  }
  const ok = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } })();
  if (!ok || ((reduce || lowPower) && !POSTER)) return; // posters stay
  if (stage && (!want || want === "hero")) hero(stage);
  const tunnel = document.getElementById("tunnel");
  if (tunnel && (!want || want === "tunnel")) cardTunnel(tunnel);
  const storyHost = document.getElementById("story-stage");
  if (storyHost && (!want || want === "story")) import("./story.js").then((m) => m.carStory(storyHost)).catch((e) => console.warn("3D story unavailable", e));
  document.querySelectorAll("[data-tunnel]").forEach((h) => { if (!want || want === "tunnel") cardTunnel(h, h.dataset.tunnel ? h.dataset.tunnel.split(",") : undefined); });
  document.querySelectorAll("[data-car]").forEach((host) => {
    if (want && want !== "car") return;
    const go = () => import("./car.js").then((m) => m.car(host)).catch((e) => console.warn("3D car unavailable", e));
    if (POSTER || host.dataset.car === "eager") go();
    else new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); go(); } }, { rootMargin: "400px" }).observe(host);
  });
  if (layerHost && (!want || want === "layers")) {
    if (POSTER) layers(layerHost);
    else new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); layers(layerHost); } }, { rootMargin: "300px" }).observe(layerHost);
  }
}
if (POSTER) boot();
else if (document.readyState === "complete") (window.requestIdleCallback || setTimeout)(boot, { timeout: 1200 });
else addEventListener("load", () => (window.requestIdleCallback || setTimeout)(boot, { timeout: 1200 }));

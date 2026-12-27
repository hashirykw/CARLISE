// See your car wrapped: sixteen pieces of film fly in and press onto the real body panels while the camera goes once round the car.
// Then stones test the film, and the visitor picks film and colour.
// Car model: "Ferrari 458 Italia" by vicent091036, CC BY 4.0 (via the three.js examples). Maker's badges are hidden.
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { THREE, FILMS, reduce, mount, drag, seg, ease, easeOut, lerp, damp, clamp } from "./common.js";
const url = (p) => new URL("../../" + p, import.meta.url).href;
/* panel, camera angle at which it is wrapped (0 = nose, 90 = left side, 180 = tail), test on the panel's box centre */
export const PANELS = [
  ["Front bumper", 22, (c) => c.z < -1.6 && c.y < 0.6], ["Bonnet", 38, (c) => c.z < -1.2 && c.y > 0.6], ["Left front wing", 56, (c) => c.x < -0.8 && c.z < -0.9], ["Left mirror", 72, (c) => c.x < -0.97 && c.y > 0.78],
  ["Screen frame", 86, (c) => c.z > -0.7 && c.z < -0.3 && Math.abs(c.x) < 0.2], ["Left door", 100, (c) => c.x < -0.8 && c.y > 0.5 && c.z < 0.45], ["Left sill", 116, (c) => c.x < -0.7 && c.y < 0.4 && c.z > 0], ["Left rear wing", 134, (c) => c.x < -0.6 && c.z > 1],
  ["Roof buttress", 152, (c) => Math.abs(c.x) < 0.3 && c.z > 0.8 && c.z < 1.15], ["Engine cover", 172, (c) => Math.abs(c.x) < 0.3 && c.y > 0.85 && c.z > 1.15], ["Rear bumper", 194, (c) => Math.abs(c.x) < 0.3 && c.z > 1.8], ["Right rear wing", 232, (c) => c.x > 0.6 && c.z > 1],
  ["Right sill", 252, (c) => c.x > 0.7 && c.y < 0.4 && c.z > 0], ["Right door", 270, (c) => c.x > 0.8 && c.y > 0.5 && c.z < 0.45], ["Right mirror", 292, (c) => c.x > 0.97 && c.y > 0.78], ["Right front wing", 312, (c) => c.x > 0.8 && c.z < -0.9]];
const NP = PANELS.length, D2 = Math.PI / 180;
function lamps(renderer) { // white tubes overhead, red tubes low at the sides: they slide over the paint as the room turns
  const s = new THREE.Scene(); s.background = new THREE.Color(0x020203);
  const b = (w, h, d, x, y, z, c, k, rz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); m.rotation.y = rz; s.add(m); };
  for (let i = -3; i <= 3; i++) b(7, 0.05, 0.28, 0, 6, i * 2.1, 0xffffff, 11, 0.5);
  b(0.1, 0.5, 13, -9, 1.1, 0, 0xff1030, 7); b(0.1, 3.2, 1.1, 9, 2.4, -4, 0xffffff, 7); b(0.1, 3.2, 0.5, 9, 2.4, 3, 0xffffff, 5); b(9, 0.35, 0.1, 0, 0.9, -10, 0xff1030, 5); b(14, 2, 0.1, 0, 3, 10, 0xffffff, 0.5); b(24, 0.1, 24, 0, -4, 0, 0xffffff, 0.02);
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.012).texture; pm.dispose(); return t;
}
const tex = (draw, n = 256) => { const c = document.createElement("canvas"); c.width = c.height = n; draw(c.getContext("2d"), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

export default function bay(host) {
  return mount(host, ({ renderer, small }) => {
    const box = host.closest("[data-bay]"), pin = box.querySelector(".bpin"), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60), env = lamps(renderer);
    renderer.shadowMap.enabled = false; renderer.toneMappingExposure = 1.12;
    const F = (n) => { const f = FILMS[n] || FILMS["ferrari-red"]; return { c: new THREE.Color(f.c), s: new THREE.Color(f.k ? f.s : f.c), m: f.m * 0.75, r: f.r * 0.8 }; };
    const bare = { c: new THREE.Color(0x6d7074), s: new THREE.Color(0x6d7074), m: 0, r: 0.62 };
    const pT = new Float32Array(NP), pC = PANELS.map(() => new THREE.Vector3()), pD = PANELS.map(() => new THREE.Vector3(0, 1, 0)), pA = PANELS.map(() => new THREE.Vector3(1, 0, 0));
    const U = { pT: { value: pT }, pC: { value: pC }, pD: { value: pD }, pA: { value: pA }, aC: { value: bare.c.clone() }, aS: { value: bare.s.clone() }, aM: { value: new THREE.Vector2(bare.m, bare.r) }, bC: { value: new THREE.Color() }, bS: { value: new THREE.Color() }, bM: { value: new THREE.Vector2() }, see: { value: 0.58 } };
    const put = (k, f) => { U[k + "C"].value.copy(f.c); U[k + "S"].value.copy(f.s); U[k + "M"].value.set(f.m, f.r); };
    let now = "ferrari-red", kind = "colour"; const white = { c: new THREE.Color(0xd9dbde), s: new THREE.Color(0xd9dbde), m: 0.1, r: 0.3 }, look = () => { const f = F(now); return kind === "ppf" ? { ...white, r: 0.1 } : kind === "wrap" ? { ...f, r: 0.6, m: f.m * 0.6 } : f; }, coat = () => (kind === "wrap" ? 0.06 : 1); put("b", look());
    const base = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.4, clearcoat: 0.05, clearcoatRoughness: 0.04, envMapIntensity: 1.2, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const film = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.3, transparent: true, side: THREE.DoubleSide, forceSinglePass: true });
    const VH = `attribute float aId,aL;uniform float pT[${NP}];uniform vec3 pC[${NP}],pD[${NP}],pA[${NP}];varying float vS,vT;\nvec3 rot(vec3 v,vec3 k,float a){float c=cos(a),s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}\n`, tint = (k) => `float eF=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),1.1);diffuseColor.rgb=mix(${k}C,${k}S,eF);`;
    base.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = VH + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvT=pT[int(aId+.5)];vS=1.;");
      s.fragmentShader = "varying float vS,vT;uniform vec3 aC,aS;uniform vec2 aM;\n" + s.fragmentShader.replace("void main() {", "void main() {\nif(vT>=.9999)discard;").replace("#include <color_fragment>", "#include <color_fragment>\n" + tint("a")).replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=aM.y;").replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor=aM.x;"); };
    /* the film: one edge touches down first, the rest is still curled away from the car */
    film.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
      s.vertexShader = VH + s.vertexShader.replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nint pi=int(aId+.5);vT=pT[pi];float sq=clamp(vT*1.7-aL*.7,0.,1.);vS=sq;float ev=pow(1.-sq,2.2);objectNormal=rot(objectNormal,pA[pi],ev*2.1);")
        .replace("#include <begin_vertex>", "vec3 transformed=vec3(position);if(vT<=.0001)transformed=vec3(0.,-60.,0.);else{transformed=pC[pi]+rot(position-pC[pi],pA[pi],ev*2.1)*(1.+ev*.12)+pD[pi]*ev*1.75+vec3(0.,ev*.55,0.)+normal*.0035;}");
      s.fragmentShader = "varying float vS,vT;uniform vec3 bC,bS;uniform vec2 bM;uniform float see;\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n" + tint("b") + "if(!gl_FrontFacing)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75),.45);diffuseColor.a=vT>=.9999?1.:mix(see,1.,smoothstep(.55,1.,vS));")
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=bM.y;").replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor=bM.x;")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nif(vT<.9999){totalEmissiveRadiance+=vec3(1.,.03,.09)*(smoothstep(.88,.965,vS)*(1.-smoothstep(.975,1.,vS))*1.5+(1.-vS)*eF*.7);}"); };
    const chrome = new THREE.MeshStandardMaterial({ color: 0x2a2b2e, metalness: 1, roughness: 0.28 }); chrome.onBeforeCompile = (s) => { s.vertexShader = "varying vec3 vWp;\n" + s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;"); s.fragmentShader = "varying vec3 vWp;\n" + s.fragmentShader.replace("void main() {", "void main() {\nif(abs(vWp.x)<.2&&abs(vWp.z)>1.35)discard;"); }; // no maker's badges
    const rim = new THREE.MeshStandardMaterial({ color: 0x17181a, metalness: 0.9, roughness: 0.3 }), glass = new THREE.MeshPhysicalMaterial({ color: 0x050506, metalness: 0.2, roughness: 0.03, transparent: true, opacity: 0.72, clearcoat: 1, envMapIntensity: 1.4 });
    const led = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xe0112f).multiplyScalar(1.25) }), wled = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(2.2) }), dark = new THREE.MeshStandardMaterial({ color: 0x101113, metalness: 0.8, roughness: 0.36 });

    /* floor: a soft disc that fades out, so the page shows behind the car */
    const disc = new THREE.Mesh(new THREE.CircleGeometry(small ? 4.6 : 7.5, 64), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tex((g, n) => { const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); r.addColorStop(0, "rgba(16,16,19,.86)"); r.addColorStop(0.45, "rgba(11,11,13,.84)"); r.addColorStop(1, "rgba(5,5,6,0)"); g.fillStyle = r; g.fillRect(0, 0, n, n); }) })); disc.rotation.x = -Math.PI / 2; disc.renderOrder = 1; scene.add(disc);
    const railM = led.clone(); railM.transparent = true; { const m = new THREE.Mesh(new THREE.RingGeometry(2.72, 2.745, 160), railM); m.rotation.x = -Math.PI / 2; m.position.y = 0.006; m.renderOrder = 3; scene.add(m); }
    const glow = tex((g, n) => { const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); r.addColorStop(0, "rgba(255,40,70,.55)"); r.addColorStop(0.4, "rgba(255,20,50,.16)"); r.addColorStop(1, "rgba(255,0,40,0)"); g.fillStyle = r; g.fillRect(0, 0, n, n); });
    const under = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 8), new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); under.rotation.x = -Math.PI / 2; under.position.y = 0.004; under.renderOrder = 2; scene.add(under);
    /* stones and the marks they leave on the film */
    const N = small ? 24 : 60, stone = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.026, 0), new THREE.MeshStandardMaterial({ color: 0x8c8780, roughness: 0.9 }), N), ringT = tex((g, n) => { g.lineWidth = 9; for (const [r, a] of [[0.44, 0.9], [0.28, 0.5]]) { g.strokeStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(n / 2, n / 2, n * r, 0, 7); g.stroke(); } }, 128);
    const mark = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ map: ringT, color: new THREE.Color(0xff6a7c).multiplyScalar(1.8), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), N), hits = []; stone.frustumCulled = mark.frustumCulled = false; mark.renderOrder = 5; scene.add(stone, mark);
    const O = new THREE.Object3D(), zero = new THREE.Matrix4().makeScale(0, 0, 0), v = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1); for (let i = 0; i < N; i++) { stone.setMatrixAt(i, zero); mark.setMatrixAt(i, zero); }

    let body, wheels = [], ready = false;
    const draco = new DRACOLoader(); draco.setDecoderPath(url("v1/js/draco/")); const ld = new GLTFLoader(); ld.setDRACOLoader(draco);
    const wait = ld.loadAsync(url("v1/models/ferrari.glb")).then((g) => { const m = g.scene.children[0], get = (n) => m.getObjectByName(n);
      body = get("body"); get("glass").material = glass; ["trim", "chrome", "metal"].forEach((n) => get(n) && (get(n).material = chrome)); ["rim_fl", "rim_fr", "rim_rr", "rim_rl"].forEach((n) => get(n) && (get(n).material = rim)); ["yellow_trim", "blue"].forEach((n) => get(n) && (get(n).visible = false)); m.traverse((o) => { if (o.name.startsWith("centre")) o.traverse((c) => c.isMesh && (c.material = dark)); }); get("leds") && (get("leds").material = wled); get("lights_red") && (get("lights_red").material = led);
      scene.add(m); m.updateMatrixWorld(true);
      { const g = body.geometry.clone().applyMatrix4(body.matrixWorld), P = g.attributes.position, I = g.index.array, n = P.count, key = new Map(), up = new Int32Array(n); // real panels are the connected parts of the mesh
        for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 2e3) * 1e8 + Math.round(P.getY(i) * 2e3) * 1e4 + Math.round(P.getZ(i) * 2e3); const j = key.get(k); if (j === undefined) key.set(k, i); up[i] = j ?? i; }
        const f = (a) => { while (up[a] !== a) { up[a] = up[up[a]]; a = up[a]; } return a; }; for (let i = 0; i < I.length; i += 3) { const a = f(I[i]); up[f(I[i + 1])] = a; up[f(I[i + 2])] = a; }
        const bx = new Map(); for (let i = 0; i < n; i++) { const r = f(i); let b = bx.get(r); if (!b) bx.set(r, (b = new THREE.Box3())); b.expandByPoint(v.fromBufferAttribute(P, i)); }
        const pb = PANELS.map(() => new THREE.Box3()), of = new Map(), c = new THREE.Vector3(); bx.forEach((b, r) => { b.getCenter(c); let k = PANELS.findIndex((p) => p[2](c)); if (k < 0) { let d = 1e9; bx.forEach((o, q) => { const j = of.get(q); if (j === undefined) return; const e = o.distanceToPoint(c); if (e < d) { d = e; k = j; } }); if (k < 0) k = 9; } of.set(r, k); pb[k].union(b); });
        const id = new Float32Array(n), al = new Float32Array(n), sz = new THREE.Vector3(); for (let i = 0; i < n; i++) { const k = of.get(f(i)), b = pb[k]; b.getSize(sz); id[i] = k; al[i] = sz.x > sz.z * 1.6 ? (P.getX(i) - b.min.x) / sz.x : (P.getZ(i) - b.min.z) / sz.z; }
        pb.forEach((b, k) => { b.getCenter(pC[k]); const a = PANELS[k][1] * D2, side = Math.abs(pC[k].x) > 0.45; pD[k].set(side ? Math.sign(pC[k].x) : 0, side ? 0.12 : pC[k].y > 0.6 ? 0.9 : 0.1, side ? 0 : pC[k].y > 0.6 ? 0 : Math.sign(pC[k].z)).normalize(); if (side) pA[k].set(0, Math.sign(pC[k].x), 0); else pA[k].set(pC[k].y > 0.6 ? -1 : 0, pC[k].y > 0.6 ? 0 : 1, 0); });
        g.setAttribute("aId", new THREE.BufferAttribute(id, 1)); g.setAttribute("aL", new THREE.BufferAttribute(al, 1)); body.visible = false; const A = new THREE.Mesh(g, base), B = new THREE.Mesh(g, film); B.frustumCulled = false; B.renderOrder = 4; m.userData.sk = [A, B]; scene.add(A, B); }
      if (small) ["carpet", "leather", "carbon_fibre", "nuts", "nuts_1", "nuts_2", "nuts_3"].forEach((n) => get(n) && (get(n).visible = false));
      wheels = ["wheel_fl", "wheel_fr", "wheel_rl", "wheel_rr"].map(get).filter(Boolean);
      const ao = new THREE.Mesh(new THREE.PlaneGeometry(2.62, 5.2), new THREE.MeshBasicMaterial({ map: new THREE.TextureLoader().load(url("v1/models/ferrari_ao.png")), blending: THREE.MultiplyBlending, toneMapped: false, transparent: true, premultipliedAlpha: true })); ao.rotation.x = -Math.PI / 2; ao.position.y = 0.006; ao.renderOrder = 2; scene.add(ao);
      if (!small) { const r = m.clone(true); r.scale.y *= -1; r.position.y = -0.004; scene.add(r); m.userData.sk.forEach((q) => { const c = q.clone(); c.renderOrder = 0; c.scale.y = -1; c.position.y = -0.004; scene.add(c); }); }
      const rc = new THREE.Raycaster(); for (let i = 0; i < N; i++) { const x = (Math.random() * 2 - 1) * 0.86, y = 0.42 + Math.random() * 0.5, d = v.set((Math.random() - 0.5) * 0.14, -0.05 - Math.random() * 0.12, 1).normalize().clone(), o = new THREE.Vector3(x, y + 0.55, -6); rc.set(o, d); const h = rc.intersectObject(body, false)[0]; if (!h) continue; const n = h.normal ? h.normal.clone() : h.face.normal.clone(); n.transformDirection(body.matrixWorld); if (n.dot(d) > 0) n.negate(); hits.push({ p: h.point.clone(), d, n, b: d.clone().reflect(n).multiplyScalar(1.5 + Math.random()).add(new THREE.Vector3((Math.random() - 0.5) * 1.2, 1.2 + Math.random(), -0.6)), o: Math.random(), q: new THREE.Quaternion().setFromUnitVectors(Z, n), s: 0.6 + Math.random() * 0.9 }); }
      ready = true; });

    const dr = drag(host, { min: -40, max: 40, k: 0.009 }); let P = 0, goal = 0, T = 0, sweep = 1, picked = false, imp = 0, spin = 0, cnt = -1, asp = 1, ang = 14; const ct = new THREE.Vector3();
    const pinned = () => getComputedStyle(pin).position === "sticky";
    addEventListener("carlise:bay", (e) => { const d = e.detail; if (d.p !== undefined) goal = d.p; const f = d.film || now, k = d.kind || kind; if (f === now && k === kind) return;
      if (k === "ppf" && kind !== "ppf") { put("a", white); base.clearcoat = 0.6; } else { put("a", look()); base.clearcoat = coat(); } now = f; kind = k; put("b", look()); film.clearcoat = coat(); U.see.value = k === "ppf" ? 0.3 : 0.58; picked = true; sweep = reduce ? 1 : 0; });
    return { scene, camera, env: "dark", wait, flow: true,
      resize(w, h) { asp = w / h; camera.aspect = asp; camera.fov = asp > 1.5 ? 30 : asp > 1 ? 31 : 40; if (asp > 1.45) camera.setViewOffset(w, h, -w * 0.13, h * 0.035, w, h); else camera.clearViewOffset(); camera.updateProjectionMatrix(); },
      update(dt) {
        if (scene.environment !== env) scene.environment = env; if (!ready) return; T += dt;
        if (pinned()) { const r = box.getBoundingClientRect(); goal = clamp(-r.top / Math.max(1, r.height - innerHeight)); }
        P = reduce ? goal : damp(P, goal, 5, dt);
        /* camera: once round the car, then low at the nose for the stones, then a slow turntable */
        const u = clamp(P / 0.6), k1 = ease(seg(P, 0.6, 0.68)), k2 = ease(seg(P, 0.78, 0.88)), free = seg(P, 0.8, 0.9); ang = 14 + 360 * u + k2 * 34;
        /* pieces */
        let done = 0; if (picked) { sweep = Math.min(1, sweep + dt / 3); for (let i = 0; i < NP; i++) pT[i] = ease(clamp((sweep * 1.45 - (i / NP) * 0.95) / 0.5)); } else for (let i = 0; i < NP; i++) pT[i] = reduce ? 1 : clamp((14 + 360 * u - (PANELS[i][1] - 9)) / 44);
        for (let i = 0; i < NP; i++) if (pT[i] >= 0.9) done++; if (done !== cnt) { cnt = done; dispatchEvent(new CustomEvent("carlise:panel", { detail: { n: done, of: NP, name: done ? PANELS[Math.min(NP, done) - 1][0] : "Bare panels" } })); }
        if (!dr.on) spin = free > 0 ? spin + dt * 0.16 * free : 0; dr.x = damp(dr.x, dr.tx, 7, dt);
        const th = ang * D2 + spin * free + dr.x, side = Math.abs(Math.sin(ang * D2)), R = (asp > 1.45 ? 7.5 : 8) - k1 * (small ? 2.6 : 1) + k1 * k2 * (small ? 2.5 : 0.9) + (asp > 1.45 ? 0 : side * 0.9), y = 1.35 + 0.55 * Math.sin(u * Math.PI) - k1 * 0.45 + k2 * 0.4 - dr.y * 2 * free; ct.set(0, 0.5, -0.75 * k1 * (1 - k2)); camera.position.set(-Math.sin(th) * R, Math.max(0.35, y) + Math.sin(T * 0.5) * 0.025, -Math.cos(th) * R); camera.lookAt(ct);
        scene.environmentRotation.y = T * 0.16 + P * 4; 
        /* stones */
        imp = damp(imp, P > 0.63 && P < 0.8 ? 1 : 0, 6, dt); railM.opacity = 1 - imp; const on = imp > 0.02; stone.visible = mark.visible = on;
        if (on) { hits.forEach((h, n) => { const c = (T * 0.42 + h.o) % 1, t = c * 2.4, A = 0.5; if (t < A) O.position.copy(h.p).addScaledVector(h.d, -(A - t) * 11); else { const u = t - A; O.position.copy(h.p).addScaledVector(h.b, u); O.position.y -= 4.4 * u * u; } O.rotation.set(t * 9, t * 7, 0); O.scale.setScalar(O.position.y < 0 ? 0 : h.s * imp); O.updateMatrix(); stone.setMatrixAt(n, O.matrix);
          const u = (t - A) / 0.75; if (u > 0 && u < 1) { O.position.copy(h.p).addScaledVector(h.n, 0.012); O.quaternion.copy(h.q); O.scale.setScalar((0.12 + easeOut(u) * 0.9) * (1 - u * u) * imp); O.updateMatrix(); mark.setMatrixAt(n, O.matrix); } else mark.setMatrixAt(n, zero); }); stone.instanceMatrix.needsUpdate = mark.instanceMatrix.needsUpdate = true; }
        under.material.opacity = 0.55 + 0.25 * Math.sin(T * 1.3) + imp * 0.3; if (small) under.material.opacity *= 1 - imp * 0.9;
      } };
  });
}

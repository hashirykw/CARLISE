// See your car wrapped: sixteen pieces of film fly in and press onto the real body panels while the camera goes once round the car.
// Then stones test the film, and the visitor picks film and colour.
// Car model: "Ferrari 458 Italia" by vicent091036, CC BY 4.0 (via the three.js examples). Maker's badges are hidden.
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { PANELS } from "./panels.mjs";
import CAR from "./car-data.json";
import { THREE, FILMS, reduce, mount, drag, seg, ease, easeOut, lerp, damp, clamp } from "./common.js";
const url = (p) => new URL("../../" + p, import.meta.url).href;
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
    const root = new THREE.Group(), piv = new THREE.Group(), car = new THREE.Group(); piv.position.y = 0.62; car.position.y = -0.62; piv.add(car); root.add(piv); scene.add(root);
    const F = (n) => { const f = FILMS[n] || FILMS["ferrari-red"]; return { c: new THREE.Color(f.c), s: new THREE.Color(f.k ? f.s : f.c), m: f.m * 0.75, r: f.r * 0.8 }; };
    const bare = { c: new THREE.Color(0x6d7074), s: new THREE.Color(0x6d7074), m: 0, r: 0.62 };
    const pT = new Float32Array(NP), pC = PANELS.map(() => new THREE.Vector3()), pD = PANELS.map(() => new THREE.Vector3(0, 1, 0)), pA = PANELS.map(() => new THREE.Vector3(1, 0, 0));
    const U = { pT: { value: pT }, pC: { value: pC }, pD: { value: pD }, pA: { value: pA }, aC: { value: bare.c.clone() }, aS: { value: bare.s.clone() }, aM: { value: new THREE.Vector2(bare.m, bare.r) }, bC: { value: new THREE.Color() }, bS: { value: new THREE.Color() }, bM: { value: new THREE.Vector2() }, see: { value: 0.58 } };
    const put = (k, f) => { U[k + "C"].value.copy(f.c); U[k + "S"].value.copy(f.s); U[k + "M"].value.set(f.m, f.r); };
    let now = "ferrari-red", kind = "colour"; const white = { c: new THREE.Color(0xd9dbde), s: new THREE.Color(0xd9dbde), m: 0.1, r: 0.3 }, look = () => { const f = F(now); return kind === "ppf" ? { ...white, r: 0.1 } : kind === "wrap" ? { ...f, r: 0.6, m: f.m * 0.6 } : f; }, coat = () => (small ? 0 : kind === "wrap" ? 0.06 : 1); put("b", look());
    const base = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.4, clearcoat: small ? 0 : 0.05, ior: small ? 1.9 : 1.5, clearcoatRoughness: 0.04, envMapIntensity: 1.2, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const film = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, clearcoat: small ? 0 : 1, ior: small ? 2 : 1.5, clearcoatRoughness: 0.03, envMapIntensity: small ? 1.5 : 1.3, transparent: true, side: THREE.DoubleSide, forceSinglePass: true });
    const VH = `attribute float _aid,_al;uniform float pT[${NP}];uniform vec3 pC[${NP}],pD[${NP}],pA[${NP}];varying float vS,vT;\nvec3 rot(vec3 v,vec3 k,float a){float c=cos(a),s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}\n`, tint = (k) => `float eF=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),1.1);diffuseColor.rgb=mix(${k}C,${k}S,eF);`;
    base.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = VH + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvT=pT[int(_aid+.5)];vS=1.;");
      s.fragmentShader = "varying float vS,vT;uniform vec3 aC,aS;uniform vec2 aM;\n" + s.fragmentShader.replace("void main() {", "void main() {\nif(vT>=.9999)discard;").replace("#include <color_fragment>", "#include <color_fragment>\n" + tint("a")).replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=aM.y;").replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor=aM.x;"); };
    /* the film: one edge touches down first, the rest is still curled away from the car */
    film.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
      s.vertexShader = VH + s.vertexShader.replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nint pi=int(_aid+.5);vT=pT[pi];float sq=clamp(vT*1.7-_al*.7,0.,1.);vS=sq;float ev=pow(1.-sq,2.2);objectNormal=rot(objectNormal,pA[pi],ev*2.1);")
        .replace("#include <begin_vertex>", "vec3 transformed=vec3(position);if(vT<=.0001)transformed=vec3(0.,-60.,0.);else{transformed=pC[pi]+rot(position-pC[pi],pA[pi],ev*2.1)*(1.+ev*.12)+pD[pi]*ev*1.75+vec3(0.,ev*.55,0.)+normal*.0035;}");
      s.fragmentShader = "varying float vS,vT;uniform vec3 bC,bS;uniform vec2 bM;uniform float see;\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n" + tint("b") + "if(!gl_FrontFacing)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75),.45);diffuseColor.a=vT>=.9999?1.:mix(see,1.,smoothstep(.55,1.,vS));")
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=bM.y;").replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor=bM.x;")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nif(vT<.9999){totalEmissiveRadiance+=vec3(1.,.03,.09)*(smoothstep(.88,.965,vS)*(1.-smoothstep(.975,1.,vS))*1.5+(1.-vS)*eF*.7);}"); };
    const M = (c, m, r, o = {}) => new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: r, ...o }), cut = (t, box) => { t.onBeforeCompile = (s) => { s.vertexShader = "varying vec3 vLp;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvLp=position;"); s.fragmentShader = "varying vec3 vLp;\n" + s.fragmentShader.replace("void main() {", `void main() {\nif(${box})discard;`); }; return t; }; // cut() removes the maker's badges
    const led = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xe0112f).multiplyScalar(1.25) }), badge = "abs(vLp.x)<.09&&abs(vLp.z)>1.98&&vLp.y>.3&&vLp.y<.62";
    const MAT = { chrome: cut(M(0x2a2b2e, 1, 0.28), "abs(vLp.x)<.2&&abs(vLp.z)>1.35"), rim: M(0xc4c7cc, 1, 0.22), wheel: M(0x9a9da3, 0.95, 0.3), dark: cut(M(0x0d0d0f, 0.3, 0.55), badge), light: cut(M(0x1b1c1f, 0.2, 0.6), badge), tire: M(0x0a0a0b, 0, 0.85), seat: M(0x2a0509, 0, 0.6), brake: M(0x55585c, 0.9, 0.35), tail: M(0x9a0418, 0.1, 0.25, { emissive: 0xb00820, emissiveIntensity: 0.9 }), led: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.7, 1.8) }), glass: small ? M(0x050506, 0.4, 0.05, { transparent: true, opacity: 0.74 }) : new THREE.MeshPhysicalMaterial({ color: 0x050506, metalness: 0.2, roughness: 0.03, transparent: true, opacity: 0.72, clearcoat: 1, envMapIntensity: 1.4 }) };

    /* floor: a soft disc that fades out, so the page shows behind the car */
    const disc = new THREE.Mesh(new THREE.CircleGeometry(small ? 4.6 : 7.5, 64), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tex((g, n) => { const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); r.addColorStop(0, "rgba(16,16,19,.86)"); r.addColorStop(0.45, "rgba(11,11,13,.84)"); r.addColorStop(1, "rgba(5,5,6,0)"); g.fillStyle = r; g.fillRect(0, 0, n, n); }) })); disc.rotation.x = -Math.PI / 2; disc.renderOrder = 1; scene.add(disc);
    const railM = led.clone(); railM.transparent = true; { const m = new THREE.Mesh(new THREE.RingGeometry(2.72, 2.745, 160), railM); m.rotation.x = -Math.PI / 2; m.position.y = 0.006; m.renderOrder = 3; scene.add(m); }
    const glow = tex((g, n) => { const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); r.addColorStop(0, "rgba(255,40,70,.55)"); r.addColorStop(0.4, "rgba(255,20,50,.16)"); r.addColorStop(1, "rgba(255,0,40,0)"); g.fillStyle = r; g.fillRect(0, 0, n, n); });
    const under = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 8), new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); under.rotation.x = -Math.PI / 2; under.position.y = 0.004; under.renderOrder = 2; scene.add(under);
    /* stones and the marks they leave on the film */
    const N = small ? 24 : 60, stone = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.026, 0), new THREE.MeshStandardMaterial({ color: 0x8c8780, roughness: 0.9 }), N), ringT = tex((g, n) => { g.lineWidth = 9; for (const [r, a] of [[0.44, 0.9], [0.28, 0.5]]) { g.strokeStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(n / 2, n / 2, n * r, 0, 7); g.stroke(); } }, 128);
    const mark = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ map: ringT, color: new THREE.Color(0xff6a7c).multiplyScalar(1.8), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), N), hits = []; stone.frustumCulled = mark.frustumCulled = false; mark.renderOrder = 5; scene.add(stone, mark);
    const O = new THREE.Object3D(), zero = new THREE.Matrix4().makeScale(0, 0, 0), v = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1); for (let i = 0; i < N; i++) { stone.setMatrixAt(i, zero); mark.setMatrixAt(i, zero); }

    /* underbody: only seen while the car turns over */
    const floor = tex((g, n) => { g.fillStyle = "#0c0c0e"; g.fillRect(0, 0, n, n); for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? "#121215" : "#0a0a0c"; g.fillRect(0, (i * n) / 26, n, n / 26); } g.fillStyle = "#e0112f"; g.fillRect(n * 0.06, 0, n * 0.018, n); g.fillRect(n * 0.922, 0, n * 0.018, n); }, 512), plate = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 4), new THREE.MeshStandardMaterial({ map: floor, emissiveMap: floor, emissive: 0xffffff, emissiveIntensity: 0.85, roughness: 0.42, metalness: 0.4 })); plate.rotation.x = Math.PI / 2; plate.position.y = 0.128; car.add(plate);
    { const im = new Image(); im.onload = () => { const c = floor.image, g = c.getContext("2d"), n = c.width; g.save(); g.translate(n / 2, n / 2); g.rotate(-Math.PI / 2); g.scale(1, 2.9); const w = n * 0.8, h = (w * im.height) / im.width; g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); floor.needsUpdate = true; }; im.src = url("img/logo-word-dark.webp"); }

    let ready = false; const aoM = new THREE.MeshBasicMaterial({ map: new THREE.TextureLoader().load(url("v1/models/ferrari_ao.png")), blending: THREE.MultiplyBlending, toneMapped: false, transparent: true, premultipliedAlpha: true });
    CAR.c.forEach((c, k) => { pC[k].fromArray(c); const side = Math.abs(c[0]) > 0.45, top = c[1] > 0.6; pD[k].set(side ? Math.sign(c[0]) : 0, side ? 0.12 : top ? 0.9 : 0.1, side || top ? 0 : Math.sign(c[2])).normalize(); side ? pA[k].set(0, Math.sign(c[0]), 0) : pA[k].set(top ? -1 : 0, top ? 0 : 1, 0); });
    CAR.h.slice(0, N).forEach((h) => { const p = new THREE.Vector3().fromArray(h), d = new THREE.Vector3().fromArray(h, 3), n = new THREE.Vector3().fromArray(h, 6); hits.push({ p, d, n, b: d.clone().reflect(n).multiplyScalar(1.5 + Math.random()).add(new THREE.Vector3((Math.random() - 0.5) * 1.2, 1.2 + Math.random(), -0.6)), o: Math.random(), q: new THREE.Quaternion().setFromUnitVectors(Z, n), s: 0.6 + Math.random() * 0.9 }); });
    const draco = new DRACOLoader(); draco.setDecoderPath(url("v1/js/draco/")); draco.setWorkerLimit(1); const ld = new GLTFLoader(); ld.setDRACOLoader(draco);
    let mir; const wait = ld.loadAsync(url(small ? "models/car-m.glb" : "models/car.glb")).then((g) => {
      g.scene.traverse((o) => { if (!o.isMesh) return; const k = o.name; if (k === "film") { const B = new THREE.Mesh(o.geometry, film); B.frustumCulled = false; B.renderOrder = 4; car.add(new THREE.Mesh(o.geometry, base), B); } else car.add(new THREE.Mesh(o.geometry, MAT[k] || MAT.dark)); }); draco.dispose();
      const ao = new THREE.Mesh(new THREE.PlaneGeometry(2.62, 5.2), aoM); ao.rotation.x = -Math.PI / 2; ao.position.y = 0.006; ao.renderOrder = 2; scene.add(ao); aoM.userData.o = ao;
      if (!small) { mir = root.clone(true); mir.scale.y = -1; mir.position.y = -0.004; mir.traverse((o) => { if (o.isMesh && o.renderOrder === 4) o.renderOrder = 0; }); scene.add(mir); }
      ready = true; });

    const dr = drag(host, { min: -60, max: 60, k: 0.009, ymin: -40, ymax: 40, ky: 0.008 }); let P = 0, goal = 0, T = 0, sweep = 1, picked = false, imp = 0, spin = 0, cnt = -1, asp = 1, ang = 14, turn = 0, turnT = 0, over = 0, overT = 0, idle = 0; const ct = new THREE.Vector3();
    const pinned = () => getComputedStyle(pin).position === "sticky";
    addEventListener("carlise:bay", (e) => { const d = e.detail; idle = 0; if (d.spin) turnT += Math.PI * 2; if (d.flip) overT += Math.PI * 2; if (d.p !== undefined) goal = d.p; const f = d.film || now, k = d.kind || kind; if (f === now && k === kind) return;
      if (k === "ppf" && kind !== "ppf") { put("a", white); base.clearcoat = small ? 0 : 0.6; } else { put("a", look()); base.clearcoat = coat(); } now = f; kind = k; put("b", look()); film.clearcoat = coat(); U.see.value = k === "ppf" ? 0.3 : 0.58; picked = true; sweep = reduce ? 1 : 0; });
    return { scene, camera, env: "dark", wait, flow: true, own: true,
      resize(w, h) { asp = w / h; camera.aspect = asp; camera.fov = asp > 1.5 ? 30 : asp > 1 ? 31 : 40; if (asp > 1.45) camera.setViewOffset(w, h, -w * 0.13, h * 0.035, w, h); else camera.clearViewOffset(); camera.updateProjectionMatrix(); },
      update(dt) {
        if (scene.environment !== env) scene.environment = env; if (!ready) return; T += dt;
        if (pinned()) { const r = box.getBoundingClientRect(); goal = clamp(-r.top / Math.max(1, r.height - innerHeight)); }
        P = reduce ? goal : damp(P, goal, small ? 9 : 6, dt); if (Math.abs(P - goal) < 0.0004) P = goal;
        /* 720 degrees: once round the car, then once over; after that the stones, then a slow turntable */
        const u = clamp(P / 0.5), f = ease(seg(P, 0.51, 0.69)), k1 = ease(seg(P, 0.69, 0.74)), k2 = ease(seg(P, 0.84, 0.9)), free = seg(P, 0.86, 0.92); ang = 14 + 360 * u + k2 * 34;
        /* pieces */
        let done = 0; if (picked) { sweep = Math.min(1, sweep + dt / 2.4); for (let i = 0; i < NP; i++) pT[i] = ease(clamp((sweep * 1.45 - (i / NP) * 0.95) / 0.5)); } else for (let i = 0; i < NP; i++) pT[i] = reduce ? 1 : clamp((14 + 360 * u - (PANELS[i][1] - 9)) / 44);
        for (let i = 0; i < NP; i++) if (pT[i] >= 0.9) done++; if (done !== cnt) { cnt = done; dispatchEvent(new CustomEvent("carlise:panel", { detail: { n: done, of: NP, name: done ? PANELS[Math.min(NP, done) - 1][0] : "Bare panels" } })); }
        const live = free > 0 || Math.abs(P - goal) > 0 || (picked && sweep < 1) || (P > 0.68 && P < 0.86) || dr.on; idle = live ? 0 : idle + 1; if (small && idle > 3) return false; // nothing moved: keep the last frame
        if (!dr.on) spin = free > 0 ? spin + dt * 0.16 * free : 0; dr.x = damp(dr.x, dr.tx, 7, dt); dr.y = damp(dr.y, dr.ty, 7, dt); turn = damp(turn, turnT, 2.6, dt); over = damp(over, overT, 2.6, dt);
        const pitch = f * Math.PI * 2 + (dr.y + over) * free, lift = 1.75 * Math.pow(Math.abs(Math.sin(pitch / 2)), 0.8) * (Math.abs(pitch % (Math.PI * 2)) < 1e-4 ? 0 : 1); piv.rotation.set(-pitch, 0, 0.16 * Math.sin(pitch) , "ZXY"); piv.position.y = 0.62 + lift; if (mir) { const q = mir.children[0]; q.position.copy(piv.position); q.quaternion.copy(piv.quaternion); }
        aoM.opacity = 1; if (aoM.userData.o) { aoM.userData.o.visible = lift < 0.02; }
        const th = ang * D2 + (spin + dr.x + turn) * free + Math.sin(f * Math.PI) * 0.5, side = Math.abs(Math.sin(ang * D2)), R = (asp > 1.45 ? 7.5 : 8) - k1 * (small ? 2.6 : 1) + k1 * k2 * (small ? 2.5 : 0.9) + (asp > 1.45 ? 0 : side * 0.9) + lift * (small ? 1.35 : 3.3), y = 1.35 + 0.55 * Math.sin(u * Math.PI) - k1 * 0.45 + k2 * 0.4 + lift * 0.35; ct.set(0, 0.5 + lift * (small ? 0.86 : 1.02), -0.75 * k1 * (1 - k2)); camera.position.set(-Math.sin(th) * R, y, -Math.cos(th) * R); camera.lookAt(ct);
        scene.environmentRotation.y = (small ? spin : T * 0.16) + P * 5; 
        /* stones */
        imp = damp(imp, P > 0.73 && P < 0.86 ? 1 : 0, 6, dt); railM.opacity = 1 - imp; const on = imp > 0.02; stone.visible = mark.visible = on;
        if (on) { hits.forEach((h, n) => { const c = (T * 0.42 + h.o) % 1, t = c * 2.4, A = 0.5; if (t < A) O.position.copy(h.p).addScaledVector(h.d, -(A - t) * 11); else { const u = t - A; O.position.copy(h.p).addScaledVector(h.b, u); O.position.y -= 4.4 * u * u; } O.rotation.set(t * 9, t * 7, 0); O.scale.setScalar(O.position.y < 0 ? 0 : h.s * imp); O.updateMatrix(); stone.setMatrixAt(n, O.matrix);
          const u = (t - A) / 0.75; if (u > 0 && u < 1) { O.position.copy(h.p).addScaledVector(h.n, 0.012); O.quaternion.copy(h.q); O.scale.setScalar((0.12 + easeOut(u) * 0.9) * (1 - u * u) * imp); O.updateMatrix(); mark.setMatrixAt(n, O.matrix); } else mark.setMatrixAt(n, zero); }); stone.instanceMatrix.needsUpdate = mark.instanceMatrix.needsUpdate = true; }
        under.material.opacity = (1 - Math.min(1, lift) * 0.6) * 0.55 + 0.25 * Math.sin(T * 1.3) + imp * 0.3; if (small) under.material.opacity *= 1 - imp * 0.9;
      } };
  });
}

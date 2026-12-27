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
function lamps(renderer, small) { // a photo studio: one big soft ceiling light, two long side strips, dark flags between them, a thin red edge at the back
  const s = new THREE.Scene(); s.background = new THREE.Color(0x060607);
  const b = (w, h, d, x, y, z, k, c = 0xffffff, ry = 0, rz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); m.rotation.set(0, ry, rz); s.add(m); };
  for (let i = 0; i < 5; i++) b(1.05 - i * 0.04, 0.05, 9 - i * 0.5, (i - 2) * 1.12, 5.6, 0, [1.3, 3.4, 5.2, 3.4, 1.3][i], 0xfffaf2); // ceiling box, brighter in the middle
  b(0.05, 0.62, 11, -7.5, 2.1, 0, 7.5, 0xf4f8ff); b(0.05, 0.3, 11, 7.5, 1.5, 0, 8, 0xf4f8ff); b(0.05, 1.7, 3, 7.4, 3.6, -4, 2.2); // long strips draw the shoulder line
  b(5, 2.2, 0.05, 1.5, 2.6, -9, 1.5, 0xfff6ea); b(9, 0.18, 0.05, 0, 0.9, 9, 1.6, 0xff3048); b(7, 2.2, 0.05, -1, 3.2, 9, 2.4);
  b(30, 0.1, 30, 0, -3, 0, 0.035); b(30, 3, 0.1, 0, 0, -12, 0.05); b(30, 3, 0.1, 0, 0, 12, 0.03);
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.006, 0.1, 100, { size: small ? 256 : 512 }).texture; pm.dispose(); return t;
}
const tex = (draw, n = 256) => { const c = document.createElement("canvas"); c.width = c.height = n; draw(c.getContext("2d"), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

export default function bay(host) {
  return mount(host, ({ renderer, small }) => {
    const box = host.closest("[data-bay]"), pin = box.querySelector(".bpin"), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60), env = lamps(renderer, small);
    renderer.shadowMap.enabled = false; renderer.toneMappingExposure = 1.22;
    const root = new THREE.Group(), piv = new THREE.Group(), car = new THREE.Group(); piv.position.y = 0.62; car.position.y = -0.62; piv.add(car); root.add(piv); scene.add(root);
    const F = (n) => { const f = FILMS[n] || FILMS["ferrari-red"]; return { c: new THREE.Color(f.c), s: new THREE.Color(f.k ? f.s : f.c), m: f.m * 0.75, r: f.r * 0.8 }; };
    const bare = { c: new THREE.Color(0x08090b), s: new THREE.Color(0x08090b), m: 0, r: 0.13 }; // gloss black factory paint
    const pT = new Float32Array(NP), pC = PANELS.map(() => new THREE.Vector3()), pD = PANELS.map(() => new THREE.Vector3(0, 1, 0)), pA = PANELS.map(() => new THREE.Vector3(1, 0, 0));
    const U = { pT: { value: pT }, pC: { value: pC }, pD: { value: pD }, pA: { value: pA }, aC: { value: bare.c.clone() }, aS: { value: bare.s.clone() }, aM: { value: new THREE.Vector2(bare.m, bare.r) }, bC: { value: new THREE.Color() }, bS: { value: new THREE.Color() }, bM: { value: new THREE.Vector2() }, see: { value: 0.58 } };
    const put = (k, f) => { U[k + "C"].value.copy(f.c); U[k + "S"].value.copy(f.s); U[k + "M"].value.set(f.m, f.r); };
    let now = "nardo-grey", kind = "wrap"; const white = { c: new THREE.Color(0xd9dbde), s: new THREE.Color(0xd9dbde), m: 0.1, r: 0.3 }, look = () => { const f = F(now); return kind === "ppf" ? { ...white, r: 0.1 } : kind === "wrap" ? { c: f.c.clone().multiplyScalar(0.5), s: f.s.clone().multiplyScalar(0.86), r: 0.43, m: f.m * 0.7 + 0.12 } : f; }, coat = () => (small ? 0 : kind === "wrap" ? 0.02 : 1); put("b", look());
    const base = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.4, clearcoat: small ? 0 : 1, ior: small ? 1.9 : 1.5, clearcoatRoughness: 0.04, envMapIntensity: 1.2, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const film = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, clearcoat: small ? 0 : 1, ior: small ? 2 : 1.5, clearcoatRoughness: 0.03, envMapIntensity: small ? 1.5 : 1.3, transparent: true, side: THREE.DoubleSide, forceSinglePass: true });
    const AOF = "reflectedLight.indirectDiffuse*=vAo;reflectedLight.directDiffuse*=mix(1.,vAo,.7);reflectedLight.directSpecular*=mix(1.,vAo,.6);float soc=clamp(pow(vAo,1.25)*1.12,0.,1.);reflectedLight.indirectSpecular*=soc;\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect*=soc;\n#endif\n";
    const VH = `attribute float _aid,_al,_ao;uniform float pT[${NP}];uniform vec3 pC[${NP}],pD[${NP}],pA[${NP}];varying float vS,vT,vAo;\nvec3 rot(vec3 v,vec3 k,float a){float c=cos(a),s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}\n`, tint = (k) => `float eF=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),1.1);diffuseColor.rgb=mix(${k}C,${k}S,eF);`;
    base.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = VH + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvT=pT[int(_aid+.5)];vS=1.;vAo=_ao;");
      s.fragmentShader = "varying float vS,vT,vAo;uniform vec3 aC,aS;uniform vec2 aM;\n" + s.fragmentShader.replace("void main() {", "void main() {\nif(vT>=.9999)discard;").replace("#include <color_fragment>", "#include <color_fragment>\n" + tint("a")).replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=aM.y;").replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor=aM.x;").replace("#include <aomap_fragment>", AOF); };
    /* the film: one edge touches down first, the rest is still curled away from the car */
    film.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
      s.vertexShader = VH + s.vertexShader.replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nint pi=int(_aid+.5);vT=pT[pi];float sq=clamp(vT*1.7-_al*.7,0.,1.);vS=sq;vAo=mix(1.,_ao,sq);float ev=pow(1.-sq,2.2);objectNormal=rot(objectNormal,pA[pi],ev*2.1);")
        .replace("#include <begin_vertex>", "vec3 transformed=vec3(position);if(vT<=.0001)transformed=vec3(0.,-60.,0.);else{transformed=pC[pi]+rot(position-pC[pi],pA[pi],ev*2.1)*(1.+ev*.12)+pD[pi]*ev*1.75+vec3(0.,ev*.55,0.)+normal*.0035;}");
      s.fragmentShader = "varying float vS,vT,vAo;uniform vec3 bC,bS;uniform vec2 bM;uniform float see;\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n" + tint("b") + "if(!gl_FrontFacing)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75),.45);diffuseColor.a=vT>=.9999?1.:mix(see,1.,smoothstep(.55,1.,vS));")
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=bM.y;").replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor=bM.x;").replace("#include <aomap_fragment>", AOF)
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nif(vT<.9999){totalEmissiveRadiance+=(vec3(1.,.82,.76)*smoothstep(.9,.97,vS)*(1.-smoothstep(.978,1.,vS))*.55+vec3(1.,.95,.92)*(1.-vS)*eF*.16);}"); };
    const fx = (t, box) => { t.onBeforeCompile = (s) => { s.vertexShader = "attribute float _ao;varying float vAo;varying vec3 vLp;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvLp=position;vAo=_ao;"); s.fragmentShader = "varying float vAo;varying vec3 vLp;\n" + s.fragmentShader.replace("void main() {", box ? `void main() {\nif(${box})discard;` : "void main() {").replace("#include <aomap_fragment>", AOF); }; t.customProgramCacheKey = () => "fx" + box; return t; }; // box cuts away the maker's badges
    const M = (c, m, r, o = {}, box = "") => fx(new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: r, ...o }), box);
    const led = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xe0112f).multiplyScalar(1.1) }), badge = "abs(vLp.x)<.09&&abs(vLp.z)>1.98&&vLp.y>.3&&vLp.y<.62";
    const MAT = { chrome: M(0x1c1d1f, 1, 0.24, {}, "abs(vLp.x)<.2&&abs(vLp.z)>1.35"), rim: M(0xd5d8dc, 1, 0.2), wheel: M(0xa4a7ac, 1, 0.3), dark: M(0x0b0b0c, 0, 0.62, {}, badge), light: M(0x131416, 0, 0.7, {}, badge), tire: M(0x0c0c0d, 0, 0.93), seat: M(0x1d1613, 0, 0.55), brake: M(0x6d7075, 1, 0.32), tail: M(0x5c0410, 0, 0.12, { emissive: 0x8a0616, emissiveIntensity: 0.7 }), led: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.95, 2.1) }), glass: small ? new THREE.MeshStandardMaterial({ color: 0x060708, metalness: 0.5, roughness: 0.04, transparent: true, opacity: 0.66 }) : new THREE.MeshPhysicalMaterial({ color: 0x050607, metalness: 0, roughness: 0.02, transparent: true, opacity: 0.6, clearcoat: 1, clearcoatRoughness: 0.01, envMapIntensity: 1.5 }) };
    const key = new THREE.DirectionalLight(0xfff4e8, 0.9); key.position.set(-3, 7, -4); scene.add(key);

    film.clearcoat = coat();
    /* floor: a soft disc that fades out, so the page shows behind the car */
    const disc = new THREE.Mesh(new THREE.CircleGeometry(small ? 4.6 : 7.5, 64), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tex((g, n) => { const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); r.addColorStop(0, "rgba(16,16,19,.86)"); r.addColorStop(0.45, "rgba(11,11,13,.84)"); r.addColorStop(1, "rgba(5,5,6,0)"); g.fillStyle = r; g.fillRect(0, 0, n, n); }) })); disc.rotation.x = -Math.PI / 2; disc.renderOrder = 1; scene.add(disc);
    const railM = led.clone(); railM.transparent = true; { const m = new THREE.Mesh(new THREE.RingGeometry(2.72, 2.745, 160), railM); m.rotation.x = -Math.PI / 2; m.position.y = 0.006; m.renderOrder = 3; scene.add(m); }
    const glow = tex((g, n) => { const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); r.addColorStop(0, "rgba(255,40,70,.55)"); r.addColorStop(0.4, "rgba(255,20,50,.16)"); r.addColorStop(1, "rgba(255,0,40,0)"); g.fillStyle = r; g.fillRect(0, 0, n, n); });
    const under = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 8), new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); under.rotation.x = -Math.PI / 2; under.position.y = 0.004; under.renderOrder = 2; scene.add(under);
    /* stones and the marks they leave on the film */
    const rock = new THREE.IcosahedronGeometry(0.03, 1); { const p = rock.attributes.position, q = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i).normalize(); const f = 0.92 + 0.16 * Math.sin(q.x * 3.1 + 1) * Math.cos(q.y * 2.6) + 0.07 * Math.sin(q.z * 4.7 + q.x * 3.1); p.setXYZ(i, q.x * 0.03 * f, q.y * 0.019 * f, q.z * 0.024 * f); } rock.computeVertexNormals(); }
    const N = small ? 26 : 60, stone = new THREE.InstancedMesh(rock, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), N), ringT = tex((g, n) => { g.lineWidth = 9; for (const [r, a] of [[0.44, 0.9], [0.28, 0.5]]) { g.strokeStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(n / 2, n / 2, n * r, 0, 7); g.stroke(); } }, 128);
    const mark = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.26, 0.26), new THREE.MeshBasicMaterial({ map: ringT, color: new THREE.Color(0xffffff).multiplyScalar(0.75), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), N), hits = []; stone.frustumCulled = mark.frustumCulled = false; mark.renderOrder = 5; scene.add(stone, mark);
    const O = new THREE.Object3D(), zero = new THREE.Matrix4().makeScale(0, 0, 0), v = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1); for (let i = 0; i < N; i++) { stone.setMatrixAt(i, zero); mark.setMatrixAt(i, zero); stone.setColorAt(i, new THREE.Color().setHSL(0.07 + Math.random() * 0.03, 0.05 + Math.random() * 0.08, 0.1 + Math.random() * 0.2)); }

    /* underbody: only seen while the car turns over */
    const floor = tex((g, n) => { g.fillStyle = "#0c0c0e"; g.fillRect(0, 0, n, n); for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? "#121215" : "#0a0a0c"; g.fillRect(0, (i * n) / 26, n, n / 26); } g.fillStyle = "#e0112f"; g.fillRect(n * 0.06, 0, n * 0.018, n); g.fillRect(n * 0.922, 0, n * 0.018, n); }, 512), plate = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 4), new THREE.MeshStandardMaterial({ map: floor, emissiveMap: floor, emissive: 0xffffff, emissiveIntensity: 0.85, roughness: 0.42, metalness: 0.4 })); plate.rotation.x = Math.PI / 2; plate.position.y = 0.128; car.add(plate);
    { const im = new Image(); im.onload = () => { const c = floor.image, g = c.getContext("2d"), n = c.width; g.save(); g.translate(n / 2, n / 2); g.rotate(-Math.PI / 2); g.scale(1, 2.9); const w = n * 0.8, h = (w * im.height) / im.width; g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); floor.needsUpdate = true; }; im.src = url("img/logo-word-dark.webp"); }

    let ready = false; const aoM = new THREE.MeshBasicMaterial({ map: new THREE.TextureLoader().load(url("v1/models/ferrari_ao.png")), blending: THREE.MultiplyBlending, toneMapped: false, transparent: true, premultipliedAlpha: true });
    CAR.c.forEach((c, k) => { pC[k].fromArray(c); const side = Math.abs(c[0]) > 0.45, top = c[1] > 0.6; pD[k].set(side ? Math.sign(c[0]) : 0, side ? 0.12 : top ? 0.9 : 0.1, side || top ? 0 : Math.sign(c[2])).normalize(); side ? pA[k].set(0, Math.sign(c[0]), 0) : pA[k].set(top ? -1 : 0, top ? 0 : 1, 0); });
    CAR.h.slice(0, N).forEach((h) => { const p = new THREE.Vector3().fromArray(h), d = new THREE.Vector3().fromArray(h, 3), n = new THREE.Vector3().fromArray(h, 6); hits.push({ p, d, n, b: d.clone().reflect(n).multiplyScalar(1.7 + Math.random() * 1.3).add(new THREE.Vector3((Math.random() - 0.5) * 1.6, 0, -0.5 - Math.random() * 0.9)), o: Math.random(), q: new THREE.Quaternion().setFromUnitVectors(Z, n), s: 0.6 + Math.random() * 0.9 }); });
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
        const th = ang * D2 + (spin + dr.x + turn) * free + Math.sin(f * Math.PI) * 0.5, side = Math.abs(Math.sin(ang * D2)), R = (asp > 1.45 ? 7.5 : 8) - k1 * (small ? 2.6 : 1) + k1 * k2 * (small ? 2.5 : 0.9) + (asp > 1.45 ? 0 : side * 0.9) + lift * (small ? 1.35 : 3.3), y = 1.35 + 0.55 * Math.sin(u * Math.PI) + k1 * (1 - k2) * 1.25 + k2 * 0.05 + lift * 0.35; ct.set(0, 0.5 + lift * (small ? 0.86 : 1.02), -0.75 * k1 * (1 - k2)); camera.position.set(-Math.sin(th) * R, y, -Math.cos(th) * R); camera.lookAt(ct);
        scene.environmentRotation.y = (small ? spin : T * 0.16) + P * 5; 
        /* stones */
        imp = damp(imp, P > 0.73 && P < 0.86 ? 1 : 0, 6, dt); railM.opacity = 1 - imp; const on = imp > 0.02; stone.visible = mark.visible = on;
        if (on) { hits.forEach((h, n) => { const c = (T * 0.42 + h.o) % 1, t = c * 2.4, A = 0.7; if (t < A) { const q = A - t; O.position.copy(h.p).addScaledVector(h.d, -(q * 7.2 - q * q * 2.2)); } else { const u = t - A; O.position.copy(h.p).addScaledVector(h.b, u); O.position.y -= 4.4 * u * u; } O.rotation.set(t * 9, t * 7, 0); O.scale.setScalar(O.position.y < 0 ? 0 : h.s * imp); O.updateMatrix(); stone.setMatrixAt(n, O.matrix);
          const u = (t - A) / 0.75; if (u > 0 && u < 1) { O.position.copy(h.p).addScaledVector(h.n, 0.012); O.quaternion.copy(h.q); O.scale.setScalar((0.12 + easeOut(u) * 0.9) * (1 - u * u) * imp); O.updateMatrix(); mark.setMatrixAt(n, O.matrix); } else mark.setMatrixAt(n, zero); }); stone.instanceMatrix.needsUpdate = mark.instanceMatrix.needsUpdate = true; }
        under.material.opacity = (1 - Math.min(1, lift) * 0.6) * 0.3 + 0.08 * Math.sin(T * 1.3) - imp * 0.1; if (small) under.material.opacity *= 1 - imp * 0.9;
      } };
  });
}

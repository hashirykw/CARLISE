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
  return mount(host, ({ renderer, small: phone }) => {
    const gpu = (() => { try { const g = renderer.getContext(), x = g.getExtension("WEBGL_debug_renderer_info"); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : ""; } catch { return ""; } })(), lite = phone || /intel|uhd|iris|hd graphics|mali|adreno|powervr/i.test(gpu), small = lite; // light build for phones and built-in laptop graphics
    const box = host.closest("[data-bay]"), pin = box.querySelector(".bpin"), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60), env = lamps(renderer, small);
    renderer.shadowMap.enabled = false; renderer.toneMappingExposure = 1.22;
    const root = new THREE.Group(), car = root; scene.add(root);
    const F = (n) => { const f = FILMS[n] || FILMS["ferrari-red"]; return { c: new THREE.Color(f.c), s: new THREE.Color(f.k ? f.s : f.c), m: f.m * 0.75, r: f.r * 0.8 }; };
    const bare = { c: new THREE.Color(0x08090b), s: new THREE.Color(0x08090b), m: 0, r: 0.13 }; // gloss black factory paint
    const pT = new Float32Array(NP), pC = PANELS.map(() => new THREE.Vector3()), pD = PANELS.map(() => new THREE.Vector3(0, 1, 0)), pA = PANELS.map(() => new THREE.Vector3(1, 0, 0));
    const U = { pT: { value: pT }, pC: { value: pC }, pD: { value: pD }, pA: { value: pA }, aC: { value: bare.c.clone() }, aS: { value: bare.s.clone() }, aM: { value: new THREE.Vector2(bare.m, bare.r) }, bC: { value: new THREE.Color() }, bS: { value: new THREE.Color() }, bM: { value: new THREE.Vector2() }, see: { value: 0.58 } };
    const put = (k, f) => { U[k + "C"].value.copy(f.c); U[k + "S"].value.copy(f.s); U[k + "M"].value.set(f.m, f.r); };
    let now = "nardo-grey", kind = "wrap"; const white = { c: new THREE.Color(0xd9dbde), s: new THREE.Color(0xd9dbde), m: 0.1, r: 0.3 }, look = () => { const f = F(now); return kind === "ppf" ? { ...white, r: 0.1 } : kind === "wrap" ? { c: f.c.clone().multiplyScalar(0.5), s: f.s.clone().multiplyScalar(0.86), r: 0.43, m: f.m * 0.7 + 0.12 } : f; }; put("b", look());
    const base = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.4, ior: 2, envMapIntensity: 1.2, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const film = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, ior: 2, envMapIntensity: 1.45, transparent: true, side: THREE.DoubleSide, forceSinglePass: true });
    const AOF = "reflectedLight.indirectDiffuse*=vAo;reflectedLight.directDiffuse*=mix(1.,vAo,.7);reflectedLight.directSpecular*=mix(1.,vAo,.6);float soc=clamp(pow(vAo,1.25)*1.12,0.,1.);reflectedLight.indirectSpecular*=soc;\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect*=soc;\n#endif\n";
    const VH = `attribute float _aid,_al,_ao;uniform float pT[${NP}];uniform vec3 pC[${NP}],pD[${NP}],pA[${NP}];varying float vS,vT,vAo;\nvec3 rot(vec3 v,vec3 k,float a){float c=cos(a),s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}\n`, tint = (k) => `float eF=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),1.1);diffuseColor.rgb=mix(${k}C,${k}S,eF);`;
    base.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = VH + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvT=pT[int(_aid+.5)];vS=1.;vAo=_ao;");
      s.fragmentShader = "varying float vS,vT,vAo;uniform vec3 aC,aS;uniform vec2 aM;\n" + s.fragmentShader.replace("void main() {", "void main() {\nif(vT>=.9999)discard;").replace("#include <color_fragment>", "#include <color_fragment>\n" + tint("a")).replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=aM.y;").replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor=aM.x;").replace("#include <aomap_fragment>", AOF); };
    /* the film: one edge touches down first, the rest is still curled away from the car */
    film.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
      s.vertexShader = VH + s.vertexShader.replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nint pi=int(_aid+.5);vT=pT[pi];float sq=clamp(vT*1.7-_al*.7,0.,1.);vS=sq;vAo=mix(1.,_ao,sq);float ev=pow(1.-sq,2.2);objectNormal=rot(objectNormal,pA[pi],ev*1.45);")
        .replace("#include <begin_vertex>", "vec3 transformed=vec3(position);if(vT<=.0001)transformed=vec3(0.,-60.,0.);else{transformed=pC[pi]+rot(position-pC[pi],pA[pi],ev*1.45)*(1.+ev*.12)+pD[pi]*ev*1.2+vec3(0.,ev*.4,0.)+normal*.0035;}");
      s.fragmentShader = "varying float vS,vT,vAo;uniform vec3 bC,bS;uniform vec2 bM;uniform float see;\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n" + tint("b") + "if(!gl_FrontFacing)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75),.45);diffuseColor.a=vT>=.9999?1.:mix(see,1.,smoothstep(.55,1.,vS));")
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=bM.y;").replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor=bM.x;").replace("#include <aomap_fragment>", AOF)
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nif(vT<.9999){totalEmissiveRadiance+=(vec3(1.,.82,.76)*smoothstep(.9,.97,vS)*(1.-smoothstep(.978,1.,vS))*.55+vec3(1.,.95,.92)*(1.-vS)*eF*.16);}"); };
    const fx = (t, box) => { t.onBeforeCompile = (s) => { s.vertexShader = "attribute float _ao;varying float vAo;varying vec3 vLp;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvLp=position;vAo=_ao;"); s.fragmentShader = "varying float vAo;varying vec3 vLp;\n" + s.fragmentShader.replace("void main() {", box ? `void main() {\nif(${box})discard;` : "void main() {").replace("#include <aomap_fragment>", AOF); }; t.customProgramCacheKey = () => "fx" + box; return t; }; // box cuts away the maker's badges
    const M = (c, m, r, o = {}, box = "") => fx(new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: r, ...o }), box);
    const led = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xe0112f).multiplyScalar(1.1) }), badge = "abs(vLp.x)<.09&&abs(vLp.z)>1.98&&vLp.y>.3&&vLp.y<.62";
    const MAT = { chrome: M(0x1c1d1f, 1, 0.24, {}, "abs(vLp.x)<.2&&abs(vLp.z)>1.35"), rim: M(0xd5d8dc, 1, 0.2), wheel: M(0xa4a7ac, 1, 0.3), dark: M(0x0b0b0c, 0, 0.62, {}, badge), light: M(0x131416, 0, 0.7, {}, badge), tire: M(0x0c0c0d, 0, 0.93), seat: M(0x1d1613, 0, 0.55), brake: M(0x6d7075, 1, 0.32), tail: M(0x5c0410, 0, 0.12, { emissive: 0x8a0616, emissiveIntensity: 0.7 }), led: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.95, 2.1) }), glass: small ? new THREE.MeshStandardMaterial({ color: 0x060708, metalness: 0.5, roughness: 0.04, transparent: true, opacity: 0.66 }) : new THREE.MeshPhysicalMaterial({ color: 0x050607, metalness: 0, roughness: 0.02, transparent: true, opacity: 0.6, clearcoat: 1, clearcoatRoughness: 0.01, envMapIntensity: 1.5 }) };
    const key = new THREE.DirectionalLight(0xfff4e8, 0.9); key.position.set(-3, 7, -4); scene.add(key);

    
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

    let ready = false; const aoM = new THREE.MeshBasicMaterial({ map: new THREE.TextureLoader().load(url("v1/models/ferrari_ao.png")), blending: THREE.MultiplyBlending, toneMapped: false, transparent: true, premultipliedAlpha: true });
    CAR.c.forEach((c, k) => { pC[k].fromArray(c); const side = Math.abs(c[0]) > 0.45, top = c[1] > 0.6; pD[k].set(side ? Math.sign(c[0]) : 0, side ? 0.12 : top ? 0.9 : 0.1, side || top ? 0 : Math.sign(c[2])).normalize(); side ? pA[k].set(0, Math.sign(c[0]), 0) : pA[k].set(top ? -1 : 0, top ? 0 : 1, 0); });
    CAR.h.slice(0, N).forEach((h) => { const p = new THREE.Vector3().fromArray(h), d = new THREE.Vector3().fromArray(h, 3), n = new THREE.Vector3().fromArray(h, 6); hits.push({ p, d, n, b: d.clone().reflect(n).multiplyScalar(1.7 + Math.random() * 1.3).add(new THREE.Vector3((Math.random() - 0.5) * 1.6, 0, -0.5 - Math.random() * 0.9)), o: Math.random(), q: new THREE.Quaternion().setFromUnitVectors(Z, n), s: 0.6 + Math.random() * 0.9 }); });
    const draco = new DRACOLoader(); draco.setDecoderPath(url("v1/js/draco/")); draco.setWorkerLimit(1); const ld = new GLTFLoader(); ld.setDRACOLoader(draco);
    let mir; const parts = (g, into) => g.scene.traverse((o) => { if (!o.isMesh) return; const k = o.name; if (k === "film") { const B = new THREE.Mesh(o.geometry, film); B.frustumCulled = false; B.renderOrder = into === car ? 4 : 0; into.add(new THREE.Mesh(o.geometry, base), B); } else if (into === car || !/^(seat|light|brake|led)$/.test(k)) into.add(new THREE.Mesh(o.geometry, MAT[k] || MAT.dark)); });
    const wait = ld.loadAsync(url(small ? "models/car-m.glb" : "models/car.glb")).then((g) => { parts(g, car);
      const ao = new THREE.Mesh(new THREE.PlaneGeometry(2.62, 5.2), aoM); ao.rotation.x = -Math.PI / 2; ao.position.y = 0.006; ao.renderOrder = 2; scene.add(ao); ready = true;
      if (!lite) setTimeout(() => ld.loadAsync(url("models/car-m.glb")).then((m) => { mir = new THREE.Group(); mir.scale.y = -1; mir.position.y = -0.004; parts(m, mir); scene.add(mir); draco.dispose(); }), 900); else draco.dispose(); }); // the floor reflection is the light model, added a moment later

    const dr = drag(host, { min: -60, max: 60, k: 0.009, ymin: -0.7, ymax: 3.6, ky: 0.012, fling: 260 }); let P = 0, goal = 0, T = 0, sweep = 1, picked = false, imp = 0, spin = 0, cnt = -1, asp = 1, ang = 14, turn = 0, turnT = 0, top = 0, topT = 0, idle = 0; const ct = new THREE.Vector3();
    /* the car leans toward the cursor on laptops; a drag or swipe turns it at any point of the scroll */
    let hx = 0, hy = 0, hX = 0, hY = 0, was = 0; if (matchMedia("(hover:hover) and (pointer:fine)").matches) { box.addEventListener("pointermove", (e) => { hX = e.clientX / innerWidth - 0.5; hY = e.clientY / innerHeight - 0.5; idle = 0; }, { passive: true }); box.addEventListener("pointerleave", () => { hX = hY = 0; idle = 0; }); }
    const pinned = () => getComputedStyle(pin).position === "sticky";
    addEventListener("carlise:bay", (e) => { const d = e.detail; idle = 0; if (d.spin) turnT += Math.PI * 2; if (d.top !== undefined) topT = d.top ? 1 : 0; if (d.p !== undefined) goal = d.p; const f = d.film || now, k = d.kind || kind; if (f === now && k === kind) return;
      if (k === "ppf" && kind !== "ppf") { put("a", white);  } else { put("a", look());  } now = f; kind = k; put("b", look());  U.see.value = k === "ppf" ? 0.3 : 0.58; picked = true; sweep = reduce ? 1 : 0; });
    return { degrade: (n) => { if (n === 1 && mir) { mir.visible = false; return true; } return false; }, scene, camera, env: "dark", wait, flow: true, own: true,
      resize(w, h) { asp = w / h; camera.aspect = asp; camera.fov = asp > 1.5 ? 30 : asp > 1 ? 31 : 40; if (asp > 1.45) camera.setViewOffset(w, h, -w * 0.13, h * 0.035, w, h); else camera.clearViewOffset(); camera.updateProjectionMatrix(); },
      update(dt) {
        if (scene.environment !== env) scene.environment = env; if (!ready) return; T += dt;
        if (pinned()) { const r = box.getBoundingClientRect(); goal = clamp(-r.top / Math.max(1, r.height - innerHeight)); }
        P = reduce ? goal : damp(P, goal, phone ? 7.5 : 4.6, dt); if (Math.abs(P - goal) < 0.0004) P = goal;
        /* one calm turn: the car stays on the floor, the camera goes round once and lifts a little on the way */
        const u0 = clamp(P / 0.64), u = lerp(u0, ease(u0), 0.35), k1 = ease(seg(P, 0.65, 0.72)), k2 = ease(seg(P, 0.82, 0.89)), free = seg(P, 0.86, 0.93); ang = 14 + 360 * u + k2 * 34;
        /* pieces */
        let done = 0; if (picked) { sweep = Math.min(1, sweep + dt / 2.4); for (let i = 0; i < NP; i++) pT[i] = ease(clamp((sweep * 1.45 - (i / NP) * 0.95) / 0.5)); } else for (let i = 0; i < NP; i++) pT[i] = reduce ? 1 : clamp((14 + 360 * u - (PANELS[i][1] - 9)) / 44);
        for (let i = 0; i < NP; i++) if (pT[i] >= 0.9) done++; if (done !== cnt) { cnt = done; dispatchEvent(new CustomEvent("carlise:panel", { detail: { n: done, of: NP, name: done ? PANELS[Math.min(NP, done) - 1][0] : "Bare panels" } })); }
        const live = free > 0 || Math.abs(P - goal) > 0 || (picked && sweep < 1) || (P > 0.66 && P < 0.86) || Math.abs(top - topT) > 1e-3 || dr.on || Math.abs(dr.x - dr.tx) + Math.abs(dr.y - dr.ty) + Math.abs(hx - hX) + Math.abs(hy - hY) > 2e-3; idle = live ? 0 : idle + 1; if (small && idle > 3) return false; // nothing moved: keep the last frame
        if (!dr.on) spin = free > 0 ? spin + dt * 0.16 * free : 0; if (P < 0.86 && !dr.on && Math.abs(goal - was) > 0.012) { dr.tx = Math.round(dr.x / (Math.PI * 2)) * Math.PI * 2; dr.ty = 0; was = goal; } if (dr.on) was = goal; // scrolling on brings the car back to its place in the turn
        dr.x = damp(dr.x, dr.tx, dr.on ? 14 : 4, dt); dr.y = damp(dr.y, dr.ty, dr.on ? 14 : 4, dt); hx = damp(hx, dr.on ? hx : hX, 3.2, dt); hy = damp(hy, dr.on ? hy : hY, 3.2, dt); turn = damp(turn, turnT, 1.9, dt); top = damp(top, topT * free, 2.4, dt);
        const th = ang * D2 + (spin + turn) * free - dr.x - hx * (0.8 + free * 0.5), side = Math.abs(Math.sin(ang * D2)), wide = asp > 1.45, R = (wide ? 7.5 : 8) - k1 * (phone ? 2.6 : 1) + k1 * k2 * (phone ? 2.5 : 0.9) + (wide ? 0 : side * 0.9) - top * (wide ? 1 : 2), y = 1.2 + 1.15 * Math.sin(u * Math.PI) ** 1.5 + k1 * (1 - k2) * 1.35 + k2 * 0.25 + dr.y + hy * 1.1 + top * 4.6; ct.set(0, 0.5 - top * 0.1, -0.75 * k1 * (1 - k2)); camera.position.set(-Math.sin(th) * R, Math.max(0.4, y), -Math.cos(th) * R); camera.lookAt(ct);
        scene.environmentRotation.y = (small ? spin : T * 0.05) + P * 3.4; 
        /* stones */
        imp = damp(imp, P > 0.69 && P < 0.85 ? 1 : 0, 6, dt); railM.opacity = 1 - imp; const on = imp > 0.02; stone.visible = mark.visible = on;
        if (on) { hits.forEach((h, n) => { const c = (T * 0.42 + h.o) % 1, t = c * 2.4, A = 0.7; if (t < A) { const q = A - t; O.position.copy(h.p).addScaledVector(h.d, -(q * 7.2 - q * q * 2.2)); } else { const u = t - A; O.position.copy(h.p).addScaledVector(h.b, u); O.position.y -= 4.4 * u * u; } O.rotation.set(t * 9, t * 7, 0); O.scale.setScalar(O.position.y < 0 ? 0 : h.s * imp); O.updateMatrix(); stone.setMatrixAt(n, O.matrix);
          const u = (t - A) / 0.75; if (u > 0 && u < 1) { O.position.copy(h.p).addScaledVector(h.n, 0.012); O.quaternion.copy(h.q); O.scale.setScalar((0.12 + easeOut(u) * 0.9) * (1 - u * u) * imp); O.updateMatrix(); mark.setMatrixAt(n, O.matrix); } else mark.setMatrixAt(n, zero); }); stone.instanceMatrix.needsUpdate = mark.instanceMatrix.needsUpdate = true; }
        under.material.opacity = 0.3 + 0.08 * Math.sin(T * 1.3) - imp * 0.1; if (small) under.material.opacity *= 1 - imp * 0.9;
      } };
  });
}

// The wrap bay: a light gantry lays film over a car, stones test it, then you choose the colour.
// Car model: "Ferrari 458 Italia" by vicent091036, CC BY 4.0 (via the three.js examples). Maker's badges are hidden.
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { THREE, FILMS, reduce, mount, drag, seg, ease, easeOut, lerp, damp, clamp } from "./common.js";
const url = (p) => new URL("../../" + p, import.meta.url).href;
const KEYS = [ // progress, camera, target
  [0.0, [4.9, 1.25, -5.5], [0, 0.55, 0]], [0.2, [6.9, 1.05, -1.4], [0, 0.5, 0]], [0.38, [5.2, 1.7, 4.4], [0, 0.5, 0.1]],
  [0.52, [2.5, 0.95, -5.4], [0.1, 0.55, -1]], [0.68, [-1.9, 0.8, -5.6], [0, 0.55, -0.9]], [0.86, [-4.9, 1.35, -5.4], [0, 0.5, 0]], [1, [-5.4, 1.45, -4.9], [0, 0.5, 0]]];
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
    const U = { eE: { value: -4 }, eC: { value: new THREE.Color(0xff2a45) }, eG: { value: 1 }, aC: { value: bare.c.clone() }, aS: { value: bare.s.clone() }, aM: { value: new THREE.Vector2(bare.m, bare.r) }, bC: { value: new THREE.Color() }, bS: { value: new THREE.Color() }, bM: { value: new THREE.Vector2() } };
    const put = (k, f) => { U[k + "C"].value.copy(f.c); U[k + "S"].value.copy(f.s); U[k + "M"].value.set(f.m, f.r); };
    let now = "ferrari-red"; put("b", F(now));
    const paint = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.25 });
    paint.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
      s.vertexShader = "varying vec3 vWp;\n" + s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;");
      s.fragmentShader = "varying vec3 vWp;uniform float eE,eG;uniform vec3 eC,aC,aS,bC,bS;uniform vec2 aM,bM;float eK;\n" + s.fragmentShader
        .replace("#include <color_fragment>", "#include <color_fragment>\nfloat eD=vWp.z-abs(vWp.y)*.28-eE;eK=1.-smoothstep(-.012,.012,eD);float eF=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),1.1);diffuseColor.rgb=mix(mix(aC,aS,eF),mix(bC,bS,eF),eK);")
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=mix(aM.y,bM.y,eK);").replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor=mix(aM.x,bM.x,eK);")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=eC*eG*(exp(-abs(eD)*46.)*2.6+exp(-abs(eD)*9.)*.28);").replace("#include <clearcoat_normal_fragment_begin>", "#include <clearcoat_normal_fragment_begin>"); };
    const chrome = new THREE.MeshStandardMaterial({ color: 0x2a2b2e, metalness: 1, roughness: 0.28 }); chrome.onBeforeCompile = (s) => { s.vertexShader = "varying vec3 vWp;\n" + s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;"); s.fragmentShader = "varying vec3 vWp;\n" + s.fragmentShader.replace("void main() {", "void main() {\nif(abs(vWp.x)<.2&&abs(vWp.z)>1.35)discard;"); }; // no maker's badges
    const rim = new THREE.MeshStandardMaterial({ color: 0x17181a, metalness: 0.9, roughness: 0.3 }), glass = new THREE.MeshPhysicalMaterial({ color: 0x050506, metalness: 0.2, roughness: 0.03, transparent: true, opacity: 0.72, clearcoat: 1, envMapIntensity: 1.4 });
    const led = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xe0112f).multiplyScalar(1.25) }), wled = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(2.2) }), dark = new THREE.MeshStandardMaterial({ color: 0x101113, metalness: 0.8, roughness: 0.36 });

    /* floor: a soft disc that fades out, so the page shows behind the car */
    const disc = new THREE.Mesh(new THREE.CircleGeometry(7.5, 64), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tex((g, n) => { const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); r.addColorStop(0, "rgba(16,16,19,.86)"); r.addColorStop(0.45, "rgba(11,11,13,.84)"); r.addColorStop(1, "rgba(5,5,6,0)"); g.fillStyle = r; g.fillRect(0, 0, n, n); }) })); disc.rotation.x = -Math.PI / 2; disc.renderOrder = 1; scene.add(disc);
    const railM = led.clone(); railM.transparent = true; const rail = (x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, 5), railM); m.position.set(x, 0.008, 0); m.renderOrder = 3; scene.add(m); }; rail(-1.62); rail(1.62);
    const glow = tex((g, n) => { const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); r.addColorStop(0, "rgba(255,40,70,.55)"); r.addColorStop(0.4, "rgba(255,20,50,.16)"); r.addColorStop(1, "rgba(255,0,40,0)"); g.fillStyle = r; g.fillRect(0, 0, n, n); });
    const under = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 8), new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); under.rotation.x = -Math.PI / 2; under.position.y = 0.004; under.renderOrder = 2; scene.add(under);
    /* ceiling chevrons */
    const tubes = new THREE.Group(); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.03, 0.06), wled); m.position.set(s * 0.98, 3.05, (i - 2.5) * 1.35); m.rotation.y = s * 0.42; tubes.add(m); } if (!small) scene.add(tubes);

    /* gantry */
    const gan = new THREE.Group(), bar = (w, h, d, x, y, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, 0); gan.add(o); };
    for (const x of [-1.5, 1.5]) { bar(0.07, 1.84, 0.035, x, 0.92, dark); bar(0.05, 1.8, 0.012, x, 0.92, led); bar(0.012, 1.8, 0.02, x + Math.sign(x) * 0.04, 0.92, led); bar(0.24, 0.05, 0.5, x, 0.025, dark); } bar(3.08, 0.09, 0.16, 0, 1.86, dark); bar(2.94, 0.02, 0.05, 0, 1.8, led); bar(2.9, 0.014, 0.17, 0, 1.915, wled);
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 40), new THREE.MeshPhysicalMaterial({ color: 0xc1030f, roughness: 0.2, clearcoat: 1 })); roll.rotation.z = Math.PI / 2; roll.position.set(0, 1.66, -0.02); gan.add(roll);
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.6, 1, 1), new THREE.MeshPhysicalMaterial({ color: 0xc1030f, transparent: true, opacity: 0.34, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); sheet.position.set(0, 1.34, 0.1); sheet.rotation.x = 0.28; gan.add(sheet);
    const gl = new THREE.PointLight(0xff2340, 5, 4, 1.6); gl.position.y = 1.4; gan.add(gl); scene.add(gan);

    /* stones and the marks they leave on the film */
    const N = small ? 24 : 60, stone = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.026, 0), new THREE.MeshStandardMaterial({ color: 0x8c8780, roughness: 0.9 }), N), ringT = tex((g, n) => { g.lineWidth = 9; for (const [r, a] of [[0.44, 0.9], [0.28, 0.5]]) { g.strokeStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(n / 2, n / 2, n * r, 0, 7); g.stroke(); } }, 128);
    const mark = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ map: ringT, color: new THREE.Color(0xff6a7c).multiplyScalar(1.8), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), N), hits = []; stone.frustumCulled = mark.frustumCulled = false; mark.renderOrder = 5; scene.add(stone, mark);
    const O = new THREE.Object3D(), zero = new THREE.Matrix4().makeScale(0, 0, 0), v = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1); for (let i = 0; i < N; i++) { stone.setMatrixAt(i, zero); mark.setMatrixAt(i, zero); }

    let body, wheels = [], ready = false;
    const draco = new DRACOLoader(); draco.setDecoderPath(url("v1/js/draco/")); const ld = new GLTFLoader(); ld.setDRACOLoader(draco);
    const wait = ld.loadAsync(url("v1/models/ferrari.glb")).then((g) => { const m = g.scene.children[0], get = (n) => m.getObjectByName(n);
      body = get("body"); body.material = paint; get("glass").material = glass; ["trim", "chrome", "metal"].forEach((n) => get(n) && (get(n).material = chrome)); ["rim_fl", "rim_fr", "rim_rr", "rim_rl"].forEach((n) => get(n) && (get(n).material = rim)); ["yellow_trim", "blue"].forEach((n) => get(n) && (get(n).visible = false)); m.traverse((o) => { if (o.name.startsWith("centre")) o.traverse((c) => c.isMesh && (c.material = dark)); }); get("leds") && (get("leds").material = wled); get("lights_red") && (get("lights_red").material = led);
      scene.add(m); m.updateMatrixWorld(true); wheels = ["wheel_fl", "wheel_fr", "wheel_rl", "wheel_rr"].map(get).filter(Boolean);
      const ao = new THREE.Mesh(new THREE.PlaneGeometry(2.62, 5.2), new THREE.MeshBasicMaterial({ map: new THREE.TextureLoader().load(url("v1/models/ferrari_ao.png")), blending: THREE.MultiplyBlending, toneMapped: false, transparent: true, premultipliedAlpha: true })); ao.rotation.x = -Math.PI / 2; ao.position.y = 0.006; ao.renderOrder = 2; scene.add(ao);
      if (!small) { const r = m.clone(true); r.scale.y *= -1; r.position.y = -0.004; const rg = gan.clone(true); rg.traverse((o) => { if (o.isLight) o.visible = false; }); rg.scale.y = -1; gan.userData.r = rg; scene.add(r, rg); }
      const rc = new THREE.Raycaster(); for (let i = 0; i < N; i++) { const x = (Math.random() * 2 - 1) * 0.86, y = 0.42 + Math.random() * 0.5, d = v.set((Math.random() - 0.5) * 0.14, -0.05 - Math.random() * 0.12, 1).normalize().clone(), o = new THREE.Vector3(x, y + 0.55, -6); rc.set(o, d); const h = rc.intersectObject(body, false)[0]; if (!h) continue; const n = h.normal ? h.normal.clone() : h.face.normal.clone(); n.transformDirection(body.matrixWorld); if (n.dot(d) > 0) n.negate(); hits.push({ p: h.point.clone(), d, n, b: d.clone().reflect(n).multiplyScalar(1.5 + Math.random()).add(new THREE.Vector3((Math.random() - 0.5) * 1.2, 1.2 + Math.random(), -0.6)), o: Math.random(), q: new THREE.Quaternion().setFromUnitVectors(Z, n), s: 0.6 + Math.random() * 0.9 }); }
      ready = true; });

    const dr = drag(host, { min: -40, max: 40, k: 0.009 }); let P = small ? 0.2 : 0, goal = P, T = 0, E = 0, picked = false, sweep = 1, imp = 0, spin = 0, first = small, asp = 1; const cp = new THREE.Vector3(), ct = new THREE.Vector3(), a3 = new THREE.Vector3(), b3 = new THREE.Vector3();
    const pinned = () => !small && getComputedStyle(pin).position === "sticky";
    addEventListener("carlise:bay", (e) => { const d = e.detail; if (d.p !== undefined) goal = d.p; if (d.film && d.film !== now) { put("a", picked || E > 0.98 ? F(now) : bare); now = d.film; put("b", F(now)); picked = true; sweep = reduce ? 1 : 0; roll.material.color.set(FILMS[now].c); sheet.material.color.set(FILMS[now].c); } });
    if (small) sweep = 0;
    return { scene, camera, env: "dark", wait,
      resize(w, h) { asp = w / h; camera.aspect = asp; camera.fov = asp > 1.5 ? 30 : asp > 1 ? 29 : 36; if (asp > 1.45) camera.setViewOffset(w, h, -w * 0.13, h * 0.035, w, h); else camera.clearViewOffset(); camera.updateProjectionMatrix(); },
      update(dt) {
        if (scene.environment !== env) scene.environment = env; if (!ready) return; T += dt;
        if (pinned()) { const r = box.getBoundingClientRect(); goal = clamp(-r.top / Math.max(1, r.height - innerHeight)); }
        P = reduce ? goal : damp(P, goal, 5, dt);
        /* film edge: scroll lays the first colour, a pick runs its own pass */
        if (picked || small) { sweep = Math.min(1, sweep + dt / 1.9); E = ease(sweep); } else E = seg(P, 0.05, 0.38);
        const z = lerp(-3.1, 2.75, E), busy = E > 0.001 && E < 0.999 ? 1 : 0; U.eE.value = E <= 0 ? -9 : E >= 1 ? 9 : z; U.eG.value = damp(U.eG.value, busy, 8, dt);
        const park = E >= 0.999 || P > 0.42; gan.position.z = damp(gan.position.z, picked ? (busy ? z : 4.4) : park ? 4.6 : z, busy ? 14 : 3, dt); const gv = clamp(1 - (gan.position.z - 2.9) / 1.4); gan.visible = gv > 0.02; gan.scale.setScalar(1); gl.intensity = 5 * gv; if (gan.userData.r) { gan.userData.r.position.z = gan.position.z; gan.userData.r.visible = gan.visible; } roll.rotation.x += dt * 5 * busy;
        /* camera */
        let i = 0; while (i < KEYS.length - 2 && P > KEYS[i + 1][0]) i++; const [p0, c0, t0] = KEYS[i], [p1, c1, t1] = KEYS[i + 1], k = ease(clamp((P - p0) / (p1 - p0))); cp.fromArray(c0).lerp(a3.fromArray(c1), k); ct.fromArray(t0).lerp(b3.fromArray(t1), k);
        const free = seg(P, 0.8, 0.92); if (!dr.on) { spin = free > 0 ? spin + dt * 0.13 * free : 0; } dr.x = damp(dr.x, dr.tx, 7, dt); const an = spin * free - dr.x * (small ? 1 : free), ca = Math.cos(an), sa = Math.sin(an), len = asp < 1.45 ? 1.18 : 1.13; cp.set(cp.x * ca - cp.z * sa, cp.y - dr.y * 2 * free, cp.x * sa + cp.z * ca).multiplyScalar(len); cp.y = Math.max(0.35, cp.y); camera.position.copy(cp); camera.position.y += Math.sin(T * 0.5) * 0.025; if (small) ct.y -= 0.12; camera.lookAt(ct);
        scene.environmentRotation.y = T * 0.16 + P * 3.2; const w = pinned() ? P * 26 : 0; wheels.forEach((o) => (o.rotation.x = w));
        /* stones */
        imp = damp(imp, P > 0.44 && P < 0.76 ? 1 : 0, 6, dt); railM.opacity = 1 - imp; const on = imp > 0.02; stone.visible = mark.visible = on;
        if (on) { hits.forEach((h, n) => { const c = (T * 0.42 + h.o) % 1, t = c * 2.4, A = 0.5; if (t < A) O.position.copy(h.p).addScaledVector(h.d, -(A - t) * 11); else { const u = t - A; O.position.copy(h.p).addScaledVector(h.b, u); O.position.y -= 4.4 * u * u; } O.rotation.set(t * 9, t * 7, 0); O.scale.setScalar(O.position.y < 0 ? 0 : h.s * imp); O.updateMatrix(); stone.setMatrixAt(n, O.matrix);
          const u = (t - A) / 0.75; if (u > 0 && u < 1) { O.position.copy(h.p).addScaledVector(h.n, 0.012); O.quaternion.copy(h.q); O.scale.setScalar((0.12 + easeOut(u) * 0.9) * (1 - u * u) * imp); O.updateMatrix(); mark.setMatrixAt(n, O.matrix); } else mark.setMatrixAt(n, zero); }); stone.instanceMatrix.needsUpdate = mark.instanceMatrix.needsUpdate = true; }
        under.material.opacity = 0.55 + 0.25 * Math.sin(T * 1.3) + imp * 0.3;
      },
      still(o) { P = goal = o.p; if (o.E !== undefined) { E = o.E; } } };
  });
}

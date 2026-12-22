// Five film lines as standing rolls. The chosen one steps forward and unrolls.
import { THREE, makeTunnel, gloss, filmMaterial, makeRoll, canvasTex, mount, damp, lerp, clamp } from "./common.js";

const H = 2.3, R = 0.33;
export default function (host) {
  const ids = ["ppf", "colour", "wrap", "tint", "arch"];
  return mount(host, ({ small }) => {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60), tun = makeTunnel(); tun.uCeil.value = 6.5; tun.uYaw.value = 0.9; tun.uWallK.value = 1.6;
    const P = (o) => new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide, ...o });
    const weave = canvasTex(256, 256, (g, w) => {
      g.fillStyle = "#101113"; g.fillRect(0, 0, w, w); const n = 8, c = w / n;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const over = (x + y) % 4 < 2; const gr = over ? g.createLinearGradient(x * c, 0, x * c + c, 0) : g.createLinearGradient(0, y * c, 0, y * c + c); gr.addColorStop(0, over ? "#1b1d20" : "#0b0c0d"); gr.addColorStop(0.5, over ? "#7a8088" : "#34383d"); gr.addColorStop(1, over ? "#1b1d20" : "#0b0c0d"); g.fillStyle = gr; g.fillRect(x * c + 0.6, y * c + 0.6, c - 1.2, c - 1.2); }
    }); weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
    const wv = weave.clone(); wv.repeat.set(7, 8); const wv2 = weave.clone(); wv2.repeat.set(4.4, 8);
    const L = { lamp: 1, soft: 0.08, wob: 0, peel: 0.004 };
    const mats = {
      ppf: [gloss(P({ color: 0xdfe6e9, roughness: 0.16 }), tun, L), gloss(P({ color: 0xe8f1f5, roughness: 0.04, transparent: true, opacity: 0.2, depthWrite: false }), tun, { ...L, lamp: 1.4 })],
      colour: [filmMaterial(tun, "ferrari-red", { mat: { side: THREE.DoubleSide } }), filmMaterial(tun, "ferrari-red", { mat: { side: THREE.DoubleSide } })],
      wrap: [gloss(P({ color: 0xffffff, map: wv, roughness: 0.3, metalness: 0.35 }), tun, { ...L, shift: 0x111214 }), gloss(P({ color: 0xffffff, map: wv2, roughness: 0.3, metalness: 0.35 }), tun, { ...L, shift: 0x111214 })],
      tint: [gloss(P({ color: 0x14181d, roughness: 0.08 }), tun, { ...L, shift: 0x1c2730 }), gloss(P({ color: 0x07090c, roughness: 0.05, transparent: true, opacity: 0.74, depthWrite: false }), tun, { ...L, shift: 0x1c2730 })],
      arch: [gloss(P({ color: 0xd8a24a, roughness: 0.12, metalness: 1 }), tun, { ...L, lamp: 1.6, shift: 0xffd48a }), gloss(P({ color: 0xd8a24a, roughness: 0.07, metalness: 1 }), tun, { ...L, lamp: 1.6, shift: 0xffd48a })],
    };
    const NS = 56, items = ids.map((id, i) => {
      const g = new THREE.Group(), r = new THREE.Group(), rr = makeRoll({ R, W: H, core: 0.14, film: mats[id][0], segs: 72, edgeColor: id === "arch" ? 0xd8b06a : id === "tint" ? 0x30343a : id === "colour" ? 0xc9a5a3 : 0xc4c8ca }); rr.rotation.z = Math.PI / 2; r.add(rr); r.position.y = H / 2 + 0.04; g.add(r);
      const geo = new THREE.PlaneGeometry(1, 1, NS, 1); const sh = new THREE.Mesh(geo, mats[id][1]); sh.castShadow = true; sh.receiveShadow = true; sh.frustumCulled = false; sh.renderOrder = 2; g.add(sh);
      const it = { id, g, r, geo, len: 0.3, k: 0, x: (i - 2) * 1.42 }; g.position.x = it.x; scene.add(g); return it;
    });
    const unroll = (it, L, t) => {
      const p = it.geo.attributes.position; let x = 0, z = 0, a = 0; const ds = L / NS, rr = R + 0.006;
      for (let i = 0; i <= NS; i++) {
        const s = i * ds; const wrap = 0.5; // last turn still on the roll
        let px, pz;
        if (s < wrap) { const th = (wrap - s) / rr; px = -Math.sin(th) * rr; pz = Math.cos(th) * rr; x = px; z = pz; a = 0; }
        else { const u = s - wrap; a = 0.42 * Math.sin(u * 1.75 + 0.1) * Math.min(1, u * 1.4) + 0.03 * Math.sin(t * 0.8 + u * 2); x += Math.cos(a) * ds; z += Math.sin(a) * ds; px = x; pz = z; }
        p.setXYZ(i, px, H + 0.03, pz); p.setXYZ(i + NS + 1, px, 0.05, pz);
      }
      p.needsUpdate = true; it.geo.computeVertexNormals();
    };
    const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-4, 8, 6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -4, near: 1, far: 22 }); key.shadow.normalBias = 0.02; key.shadow.bias = -0.0004; key.shadow.radius = 6; scene.add(key);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.3 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

    let sel = window.__sel ?? 0, camx = 0, run = 0, w = 1, h = 1, mx = 0, smx = 0;
    addEventListener("carlise:line", (e) => { const i = ids.indexOf(e.detail); if (i >= 0) sel = i; });
    addEventListener("carlise:film", (e) => mats.colour.forEach((m) => m.userData.set(e.detail)));
    const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
    const pick = (e) => { const b = host.getBoundingClientRect(); v2.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(v2, camera); const hit = ray.intersectObjects(items.map((i) => i.r), true)[0]; if (!hit) return -1; return items.findIndex((i) => { let o = hit.object; while (o) { if (o === i.r) return true; o = o.parent; } return false; }); };
    host.addEventListener("click", (e) => { const i = pick(e); if (i >= 0) host.dispatchEvent(new CustomEvent("pick", { detail: ids[i], bubbles: true })); });
    host.addEventListener("pointermove", (e) => { const b = host.getBoundingClientRect(); mx = (e.clientX - b.left) / b.width - 0.5; host.style.cursor = pick(e) >= 0 ? "pointer" : ""; });
    return {
      scene, camera,
      setTheme(t) { const d = t === "dark"; tun.uLamp.value = d ? 1 : 0.8; tun.uGlow.value = d ? 0.12 : 0.05; key.intensity = d ? 1 : 2; floor.material.opacity = d ? 0.6 : 0.18; },
      resize(a, b) { w = a; h = b; camera.aspect = a / b; camera.updateProjectionMatrix(); },
      update(dt, t, still) {
        if (!still) run += dt; const K = still ? 60 : 5; smx = damp(smx, mx, 3, dt);
        mats.colour.forEach((m) => m.userData.step(still ? 1 : dt));
        const narrow = w / h < 1.35;
        items.forEach((it, i) => {
          const on = i === sel; it.k = damp(it.k, on ? 1 : 0, K, dt);
          const d = i - sel, spread = narrow ? 1.0 : 1;
          it.g.position.z = lerp(-0.15 * Math.abs(i - 2), 1.25, it.k); it.g.position.x = it.x * spread + (d > 0 ? 0.34 : d < 0 ? -0.3 : -0.3 * (sel > 2 ? 1.6 : 0.8));
          it.r.rotation.y = -it.k * 1.4 + 0.2 * i; unroll(it, lerp(0.62, 1.95, it.k), run + i);
        });
        const tx = narrow ? items[sel].g.position.x + 0.42 : (sel - 2) * 0.22; camx = damp(camx, tx, K, dt);
        const dist = narrow ? 7.6 : clamp(16.6 / (w / h), 7.15, 11); camera.position.set(camx + smx * 0.9, 1.75, dist); camera.lookAt(camx, 1.12, 0);
        tun.uShiftL.value.set(Math.sin(run * 0.2) * 1.2 + smx * 2, run * 0.15);
      },
    };
  });
}

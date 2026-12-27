// Private label studio: the buyer's own name (or logo file) printed on cartons, liner and core.
import { THREE, FILMS, makeTunnel, gloss, filmMaterial, canvasTex, mount, drag, damp, clamp, DISPLAY } from "./common.js";

const BW = 3.9, BH = 0.42;
export const BOXES = { black: { bg: "#191a1d", ink: null, line: "#33363c", sub: "#8c9097" }, red: { bg: "#c70a22", ink: "#0f1012", line: "#b00419", sub: "#2a0308" }, white: { bg: "#f3f3f1", ink: null, line: "#e4e4e1", sub: "#55585d" }, kraft: { bg: "#b98f62", ink: "#17120c", line: "#ae8455", sub: "#3f2f1c" } };

export default function (host) {
  return mount(host, ({ small }) => {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60), tun = makeTunnel(); tun.uCeil.value = 5; tun.uYaw.value = 1.1;
    const st = { name: "YOUR BRAND", box: "black", ink: "#e0112f", film: "sapphire-blue", logo: null, product: "Paint protection film", ...(window.__label || {}) };
    const fit = (g, txt, weight, px, max) => { let s = px; do { g.font = `${weight} ${s}px ${DISPLAY}`; try { g.fontStretch = "expanded"; } catch {} s -= 4; } while (g.measureText(txt).width > max && s > 20); return s + 4; };
    const mark = (g, x, y, h, max, col, align = "left") => {
      if (st.logo) { const r = Math.min(h * 1.35 / st.logo.height, max / st.logo.width), w = st.logo.width * r, hh = st.logo.height * r; g.drawImage(st.logo, align === "center" ? x - w / 2 : x, y - hh / 2, w, hh); return; }
      g.fillStyle = col; g.textBaseline = "middle"; g.textAlign = align; fit(g, st.name, 800, h, max); g.fillText(st.name, x, y + h * 0.04);
    };
    const hex = (g, w, h, col) => { g.strokeStyle = col; g.lineWidth = 2.4; const s = 17; for (let y = -s; y < h + s; y += s * 1.5) for (let x = (Math.round(y / (s * 1.5)) % 2) * s * 0.866 - s; x < w + s; x += s * 1.732) { g.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; g[i ? "lineTo" : "moveTo"](x + s * Math.cos(a), y + s * Math.sin(a)); } g.closePath(); g.stroke(); } };
    const face = (top) => (g, w, h) => {
      const b = BOXES[st.box], ink = b.ink || st.ink; g.fillStyle = b.bg; g.fillRect(0, 0, w, h); hex(g, w, h, b.line);
      const f = g.createLinearGradient(0, 0, w, 0); f.addColorStop(0, b.bg); f.addColorStop(0.42, b.bg + "00"); g.fillStyle = f; g.fillRect(0, 0, w, h);
      mark(g, 120, h * 0.5, h * 0.5, w * 0.46, ink);
      g.textAlign = "right"; g.fillStyle = ink; g.textBaseline = "middle"; fit(g, st.product, 700, h * 0.2, w * 0.3); g.fillText(st.product, w - 120, h * 0.4);
      g.fillStyle = b.sub; g.font = `500 ${h * 0.115}px ${DISPLAY}`; g.fillText(top ? "Handle with care, store at 18–28 °C" : "1.52 m × 15 m, one roll", w - 120, h * 0.62);
    };
    const end = (g, w, h) => {
      const b = BOXES[st.box], ink = b.ink || st.ink; g.fillStyle = b.bg; g.fillRect(0, 0, w, h); mark(g, w / 2, h * 0.24, h * 0.13, w * 0.78, ink, "center");
      g.fillStyle = "#f6f6f4"; g.fillRect(w * 0.12, h * 0.42, w * 0.76, h * 0.44); g.fillStyle = FILMS[st.film].c; g.fillRect(w * 0.16, h * 0.47, w * 0.2, h * 0.34);
      g.fillStyle = "#17181a"; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.font = `700 ${h * 0.062}px ${DISPLAY}`; g.fillText(FILMS[st.film].name, w * 0.41, h * 0.55, w * 0.44); g.font = `500 ${h * 0.05}px ${DISPLAY}`; g.fillText("1.52 × 15 m", w * 0.41, h * 0.64); g.fillText("Batch label", w * 0.41, h * 0.72);
      for (let i = 0; i < 34; i++) { const bw = 1 + ((i * 7) % 4); g.fillRect(w * 0.41 + i * w * 0.0128, h * 0.755, bw, h * 0.055); }
    };
    const TW = small ? 1400 : 2600, TH = Math.round(TW * BH / BW);
    const tF = canvasTex(TW, TH, face(false)), tT = canvasTex(TW, TH, face(true)), tE = canvasTex(512, 512, end), tE2 = canvasTex(512, 512, end);
    const card = (map) => gloss(new THREE.MeshPhysicalMaterial({ map, roughness: 0.5, clearcoat: 0.55, clearcoatRoughness: 0.28 }), tun, { lamp: 0.13, soft: 0.5, peel: 0.001 });
    const plain = card(null), mF = card(tF), mT = card(tT), mE = card(tE), mE2 = card(tE2); const set = [mE2, mE, mT, plain, mF, plain];
    const boxG = new THREE.BoxGeometry(BW, BH, BH);
    const grp = new THREE.Group(); scene.add(grp);
    const cartons = [[0.1, BH / 2, -0.62, 0.0], [-0.12, BH / 2, -1.12, 0.02], [0.02, BH * 1.5 + 0.004, -0.83, -0.035]].map(([x, y, z, r]) => { const m = new THREE.Mesh(boxG, set); m.position.set(x, y, z); m.rotation.y = r; m.castShadow = m.receiveShadow = true; grp.add(m); return m; });
    // roll with printed liner sleeve
    const rR = 0.185, rl = new THREE.Group(); rl.position.set(0.12, rR, 0.28); rl.rotation.y = 0.07; grp.add(rl);
    const film = filmMaterial(tun, st.film, { soft: 0.05, wob: 0.006 }), body = new THREE.Mesh(new THREE.CylinderGeometry(rR, rR, 3.6, 72, 1, true), film);
    const lin = (g, w, h) => { g.fillStyle = "#f4f3f0"; g.fillRect(0, 0, w, h); const ink = BOXES[st.box].ink ? (st.box === "red" ? "#c70a22" : "#17120c") : st.ink; for (let r = 0; r < 4; r++) for (let c = -1; c < 5; c++) { g.save(); g.translate(c * w / 4 + (r % 2) * w / 8 + w / 8, (r + 0.5) * h / 4); g.rotate(-0.3); mark(g, 0, 0, 40, w / 5.2, ink === "#ffffff" ? "#17181a" : ink, "center"); g.restore(); } };
    const tL = canvasTex(1024, 512, lin); tL.wrapS = tL.wrapT = THREE.RepeatWrapping; tL.repeat.set(1, 1); tL.center.set(0.5, 0.5); tL.rotation = -Math.PI / 2;
    const linM = gloss(new THREE.MeshPhysicalMaterial({ map: tL, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.2 }), tun, { lamp: 0.4, soft: 0.3 });
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(rR + 0.007, rR + 0.007, 2.45, 72, 1, true), linM); sleeve.position.y = -0.5;
    const spin = new THREE.Group(); spin.add(body, sleeve); spin.rotation.z = Math.PI / 2; rl.add(spin);
    const coreM = new THREE.MeshPhysicalMaterial({ color: 0x111214, roughness: 0.45, clearcoat: 0.4, side: THREE.DoubleSide }), edgeM = new THREE.MeshPhysicalMaterial({ color: 0xb9bcc0, roughness: 0.4 });
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.RingGeometry(0.1, rR, 64), edgeM); e.position.y = s * 1.8; e.rotation.x = -s * Math.PI / 2; spin.add(e); }
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.68, 48, 1, true), coreM), plug = new THREE.Mesh(new THREE.CircleGeometry(0.086, 40), coreM); plug.position.y = 1.8; plug.rotation.x = -Math.PI / 2; const plug2 = plug.clone(); plug2.position.y = -1.8; plug2.rotation.x = Math.PI / 2; spin.add(core, plug, plug2);
    spin.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });

    const key = new THREE.DirectionalLight(0xffffff, 2); key.position.set(-3, 6, 4.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -3.5, right: 3.5, top: 3, bottom: -3, near: 1, far: 16 }); key.shadow.normalBias = 0.012; key.shadow.bias = -0.0004; key.shadow.radius = 6; scene.add(key);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.3 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const redraw = () => { [tF, tT, tE, tE2, tL].forEach((t) => { t.userData.g.clearRect(0, 0, t.userData.c.width, t.userData.c.height); t.userData.draw(t.userData.g, t.userData.c.width, t.userData.c.height); t.needsUpdate = true; }); plain.color.set(BOXES[st.box].bg); pop = 1; };
    let pop = 0, w = 1, h = 1, run = 0; const d = drag(host, { min: -0.75, max: 0.95 });
    document.fonts?.load(`800 40px "Mona Sans"`).then(redraw); redraw(); pop = 0;
    addEventListener("carlise:label", (e) => { Object.assign(st, e.detail); if (e.detail.film) film.userData.set(e.detail.film); redraw(); host.__scene?.renderer && matchMedia("(prefers-reduced-motion: reduce)").matches && host.__scene.once(); });
    return {
      scene, camera, redraw,
      setTheme(t) { const k = t === "dark"; tun.uLamp.value = 1; tun.uGlow.value = 0.1; key.intensity = k ? 1.7 : 2.4; floor.material.opacity = k ? 0.55 : 0.2; },
      resize(a, b) { w = a; h = b; camera.aspect = a / b; camera.updateProjectionMatrix(); },
      update(dt, t, still) {
        if (!still) run += dt; d.x = damp(d.x, d.tx, 7, dt); d.y = damp(d.y, d.ty, 7, dt); if (!d.on) d.tx = damp(d.tx, 0, 0.35, dt);
        film.userData.step(still ? 1 : dt); pop = damp(pop, 0, 5, dt);
        const a = -0.42 + d.x + Math.sin(run * 0.3) * 0.05, dist = clamp(10 / (w / h), 5.9, 13.4), el = 0.5 + d.y;
        camera.position.set(Math.sin(a) * dist * Math.cos(el), Math.sin(el) * dist, Math.cos(a) * dist * Math.cos(el)); camera.lookAt(-0.06, 0.2, -0.35);
        cartons.forEach((c, i) => (c.scale.setScalar(1 + pop * 0.012 * (i + 1)))); spin.rotation.x = pop * 0.5;
        tun.uShiftL.value.set(Math.sin(run * 0.2) * 1.2 + d.x * 3, run * 0.12);
      },
    };
  });
}

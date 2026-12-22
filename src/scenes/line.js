// Hero and scroll story: master roll on the converting line, the film split into its layers, the finished 1.52 m roll.
import { THREE, FILMS, makeTunnel, gloss, filmMaterial, makeRoll, canvasTex, mount, logo, wide, lerp, seg, ease, easeOut, damp, clamp, reduce } from "./common.js";

const W = 3.8;

/* belt path through rollers: tangents and arcs in the (z, y) plane */
function threadPath(nodes, n) {
  const pts = []; const T = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    const a = nodes[i], b = nodes[i + 1], dx = b.z - a.z, dy = b.y - a.y, L = Math.hypot(dx, dy), k = a.s * a.r - b.s * b.r;
    const phi = Math.atan2(dy, dx) + Math.asin(k / L), rx = Math.sin(phi), ry = -Math.cos(phi);
    T.push([{ z: a.z + a.s * a.r * rx, y: a.y + a.s * a.r * ry }, { z: b.z + b.s * b.r * rx, y: b.y + b.s * b.r * ry }]);
  }
  for (let i = 0; i < T.length; i++) {
    const [p, q] = T[i]; const m = 40; for (let j = 0; j <= m; j++) pts.push([lerp(p.z, q.z, j / m), lerp(p.y, q.y, j / m)]);
    const nd = nodes[i + 1], nx = T[i + 1]; if (!nx || !nd.r) continue;
    let a0 = Math.atan2(q.y - nd.y, q.z - nd.z), a1 = Math.atan2(nx[0].y - nd.y, nx[0].z - nd.z);
    if (nd.s > 0) while (a1 < a0) a1 += Math.PI * 2; else while (a1 > a0) a1 -= Math.PI * 2;
    for (let j = 1; j < 24; j++) { const t = lerp(a0, a1, j / 24); pts.push([nd.z + nd.r * Math.cos(t), nd.y + nd.r * Math.sin(t)]); }
  }
  const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tot = len.at(-1), out = []; let j = 0;
  for (let i = 0; i < n; i++) { const d = (tot * i) / (n - 1); while (j < len.length - 2 && len[j + 1] < d) j++; const t = (d - len[j]) / (len[j + 1] - len[j] || 1); out.push([lerp(pts[j][0], pts[j + 1][0], t), lerp(pts[j][1], pts[j + 1][1], t), d]); }
  return { pts: out, tot };
}

export default function (host) {
  const ui = document.querySelector("[data-line-ui]");
  return mount(host, ({ small }) => {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80), tun = makeTunnel();
    const film = filmMaterial(tun, "ferrari-red", { wob: 0.0, soft: 0.07 }); film.side = THREE.FrontSide;
    const rollFilm = filmMaterial(tun, "ferrari-red", { wob: 0.012, soft: 0.09 });
    const steel = gloss(new THREE.MeshPhysicalMaterial({ color: 0xc9ccd0, metalness: 1, roughness: 0.2 }), tun, { lamp: 2.2, soft: 0.1, peel: 0.002 });
    const dark = gloss(new THREE.MeshPhysicalMaterial({ color: 0x15171a, metalness: 0.6, roughness: 0.42, clearcoat: 0.3 }), tun, { lamp: 0.7, soft: 0.3 });
    const linerT = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = "#f3f2ef"; g.fillRect(0, 0, w, h); });
    linerT.wrapS = linerT.wrapT = THREE.RepeatWrapping;
    const liner = gloss(new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: linerT, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.3, side: THREE.BackSide }), tun, { lamp: 0.35, soft: 0.4 });
    const linerFront = liner.clone(); linerFront.side = THREE.DoubleSide; gloss(linerFront, tun, { lamp: 0.35, soft: 0.4 }); linerFront.map = linerT;
    logo().then((im) => { if (!im) return; const g = linerT.userData.g; g.save(); g.fillStyle = "#f3f2ef"; g.fillRect(0, 0, 1024, 1024); for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) { g.save(); g.translate(c * 512 + (r % 2) * 256 + 60, r * 256 + 120); g.rotate(-0.32); g.globalAlpha = 0.9; g.drawImage(im, 0, 0, 300, 300 * im.height / im.width); g.restore(); } g.restore(); linerT.needsUpdate = true; });

    /* ----- the converting line ----- */
    const line = new THREE.Group(); scene.add(line);
    const R0 = 1.02, roll = makeRoll({ R: R0, W, core: 0.3, film: rollFilm, edgeColor: 0xb9b4b2 }); roll.position.set(0, 2.55, -2.35); line.add(roll);
    const nodes = [
      { z: -2.35, y: 2.55, r: R0 + 0.004, s: -1 }, { z: -1.15, y: 0.62, r: 0.2, s: 1 }, { z: -0.35, y: 1.5, r: 0.2, s: -1 },
      { z: 0.75, y: 0.32, r: 0.2, s: 1 }, { z: 9.5, y: 0.02, r: 0, s: 1 },
    ];
    const NX = small ? 14 : 26, NY = small ? 150 : 240, path = threadPath(nodes, NY);
    const geo = new THREE.PlaneGeometry(1, 1, NX, NY - 1), pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let j = 0; j < NY; j++) for (let i = 0; i <= NX; i++) uv.setXY(j * (NX + 1) + i, (i / NX) * 2, -path.pts[j][2] / 1.9);
    const base = new Float32Array(pos.count * 3);
    for (let j = 0; j < NY; j++) for (let i = 0; i <= NX; i++) { const k = (j * (NX + 1) + i) * 3; base[k] = (i / NX - 0.5) * W; base[k + 1] = path.pts[j][1]; base[k + 2] = path.pts[j][0]; }
    const wave = (t) => {
      for (let j = 0; j < NY; j++) {
        const z = path.pts[j][0], a = clamp((z - 1.1) / 1.6) * 0.03 * (1 + clamp((z - 2) / 5) * 1.4);
        for (let i = 0; i <= NX; i++) {
          const k = j * (NX + 1) + i, x = base[k * 3];
          pos.setXYZ(k, x, base[k * 3 + 1] + a * (Math.sin(z * 1.5 - t * 1.1 + x * 0.55) + 0.55 * Math.sin(x * 2.1 + z * 0.7 + t * 0.7)), base[k * 3 + 2]);
        }
      }
      pos.needsUpdate = true; geo.computeVertexNormals();
    };
    wave(0);
    const web = new THREE.Mesh(geo, film), back = new THREE.Mesh(geo, liner);
    web.castShadow = web.receiveShadow = back.receiveShadow = true; web.frustumCulled = back.frustumCulled = false; line.add(web, back);
    const idlers = [];
    for (const n of nodes.slice(1, 4)) {
      const g = new THREE.Group(); g.position.set(0, n.y, n.z);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(n.r - 0.006, n.r - 0.006, W + 0.5, 56, 1), steel); c.rotation.z = Math.PI / 2; c.castShadow = true; g.add(c);
      for (const s of [-1, 1]) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.5, 24), steel); b.rotation.z = Math.PI / 2; b.position.x = s * (W / 2 + 0.42); g.add(b);
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 40), dark); p.rotation.z = Math.PI / 2; p.position.x = s * (W / 2 + 0.52); p.castShadow = true; g.add(p);
      }
      line.add(g); idlers.push({ g: c, s: n.s, r: n.r });
    }
    // frame: two slim side plates that carry the bearings
    const sh = new THREE.Shape(); const P = [[-2.72, -0.6], [-2.72, 2.35], [-2.55, 2.78], [-2.15, 2.78], [-1.98, 2.35], [-1.9, 1.35], [-0.65, 1.75], [-0.1, 1.72], [0.1, 1.35], [1.0, 0.55], [1.1, 0.3], [1.1, -0.6]];
    P.forEach((p, i) => (i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])));
    const win = new THREE.Path(); [[-2.45, -0.15], [-2.45, 0.85], [-1.2, 1.2], [-0.75, 0.6], [-0.4, -0.15]].forEach((p, i) => (i ? win.lineTo(p[0], p[1]) : win.moveTo(p[0], p[1]))); sh.holes.push(win);
    const plate = new THREE.ExtrudeGeometry(sh, { depth: 0.09, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 });
    for (const s of [-1, 1]) { const m = new THREE.Mesh(plate, dark); m.rotation.y = -Math.PI / 2; m.position.x = s * (W / 2 + 0.66) + 0.045; m.castShadow = m.receiveShadow = true; line.add(m); }
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, W + 1.7, 32), steel); shaft.rotation.z = Math.PI / 2; shaft.position.copy(roll.position); line.add(shaft);
    for (const s of [-1, 1]) { const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.22, 40), steel); ch.rotation.z = Math.PI / 2; ch.position.set(s * (W / 2 + 0.2), roll.position.y, roll.position.z); line.add(ch); }
    line.rotation.y = 0.3;

    /* ----- four layers ----- */
    const stack = new THREE.Group(); scene.add(stack);
    const slab = (w, d, t, m) => { const s = new THREE.Shape(), r = 0.06, x = w / 2, y = d / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 8 }); g.rotateX(-Math.PI / 2); const me = new THREE.Mesh(g, m); me.castShadow = me.receiveShadow = true; return me; };
    const clear = (c, o, r) => gloss(new THREE.MeshPhysicalMaterial({ color: c, transparent: true, opacity: o, roughness: r, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide, depthWrite: false }), tun, { lamp: 1.2, soft: 0.08, peel: 0.004 });
    const topM = clear(0xdfe9ee, 0.2, 0.05), adhM = clear(0xf1ead9, 0.5, 0.55), tpuM = filmMaterial(tun, "ferrari-red", { soft: 0.08 });
    const LW = 3.1, LD = 2.15;
    const layers = [slab(LW, LD, 0.02, topM), slab(LW, LD, 0.07, tpuM), slab(LW, LD, 0.02, adhM), slab(LW, LD, 0.025, linerFront)];
    { const u = layers[3].geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 0.62, u.getY(i) * 0.62); }
    layers.forEach((l, i) => { l.renderOrder = 4 - i; stack.add(l); });
    layers[0].castShadow = false; layers[2].castShadow = false;

    /* ----- the finished roll ----- */
    const fin = new THREE.Group(); scene.add(fin);
    const finFilm = filmMaterial(tun, "ferrari-red", { wob: 0.01, soft: 0.05 });
    const fr = makeRoll({ R: 0.33, W, core: 0.17, film: finFilm, segs: 96 }); fin.add(fr);
    const dimM = new THREE.MeshBasicMaterial({ color: 0xd60826 });
    const bar = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.006), dimM); m.position.set(x, y, 0.33); fin.add(m); return m; };
    const dims = [bar(W, 0.008, 0, -0.72), bar(0.008, 0.3, -W / 2, -0.62), bar(0.008, 0.3, W / 2, -0.62)];

    /* ----- light and ground ----- */
    const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-3.5, 9, 4.5); key.castShadow = true; key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
    Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 22 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 5; scene.add(key, key.target);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.4 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.62; ground.receiveShadow = true; scene.add(ground);

    /* ----- camera moves ----- */
    const KM = [
      { p: 0.0, c: [-6.4, 5.0, 16.4], t: [0.35, 1.0, 0.5], s: [0.03, -0.262] }, { p: 0.2, c: [-2.4, 4.2, 12.4], t: [0.9, 0.4, 2.4], s: [0, -0.16] },
      { p: 0.34, c: [-5.4, 6.2, 11.8], t: [0, 0.72, 0], s: [0, 0.0] }, { p: 0.62, c: [-4.6, 5.7, 12.0], t: [0, 0.72, 0], s: [0, 0.0] },
      { p: 0.8, c: [1.2, 1.4, 16.6], t: [0, 0, 0], s: [0, 0.1] }, { p: 1, c: [-0.8, 1.1, 16], t: [0, 0, 0], s: [0, 0.1] },
    ], KD = [
      { p: 0.0, c: [-5.2, 3.7, 9.9], t: [0.1, 1.2, -0.1], s: [-0.275, 0.0] }, { p: 0.2, c: [-1.6, 2.6, 7.2], t: [1.1, 0.4, 2.2], s: [-0.12, 0] },
      { p: 0.34, c: [-2.9, 3.5, 6.4], t: [0, 0.72, 0], s: [-0.19, 0] }, { p: 0.62, c: [-2.4, 3.0, 6.6], t: [0, 0.72, 0], s: [-0.19, 0] },
      { p: 0.8, c: [1.1, 0.9, 7.6], t: [0, -0.05, 0], s: [0, 0.04] }, { p: 1, c: [-0.5, 0.55, 7.2], t: [0, -0.05, 0], s: [0, 0.04] },
    ];
    let KF = KD; const cp = new THREE.Vector3(), ct = new THREE.Vector3(), va = new THREE.Vector3(), vb = new THREE.Vector3(), sf = [0, 0];
    const cam = (p) => {
      let i = 0; while (i < KF.length - 2 && KF[i + 1].p < p) i++;
      const a = KF[i], b = KF[i + 1], t = ease(seg(p, a.p, b.p));
      cp.copy(va.fromArray(a.c)).lerp(vb.fromArray(b.c), t); ct.copy(va.fromArray(a.t)).lerp(vb.fromArray(b.t), t); sf[0] = lerp(a.s[0], b.s[0], t); sf[1] = lerp(a.s[1], b.s[1], t);
    };
    const fade = (g, o) => { g.visible = o > 0.004; g.traverse((m) => { if (!m.isMesh) return; const mt = m.material; const tr = o < 0.996; if (mt.userData.base === undefined) mt.userData.base = mt.opacity; if (mt.userData.tr === undefined) mt.userData.tr = mt.transparent; if (mt.transparent !== (tr || mt.userData.tr)) { mt.transparent = tr || mt.userData.tr; mt.needsUpdate = true; } mt.opacity = mt.userData.base * o; m.castShadow = o > 0.6 && !mt.userData.tr; }); };

    let vw = 1, vh = 1, prog = 0, tp = 0, mx = 0, my = 0, sx = 0, sy = 0, run = 0;
    const sticky = host.closest("[data-story]");
    addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
    addEventListener("carlise:film", (e) => { for (const m of [film, rollFilm, tpuM, finFilm]) m.userData.set(e.detail); });
    const readScroll = () => { if (!sticky) return 0; const r = sticky.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
    const anchors = layers.map(() => ({ x: 0, y: 0 }));

    return {
      scene, camera,
      setTheme(t) { const d = t === "dark"; tun.uLamp.value = d ? 1 : 0.85; tun.uGlow.value = d ? 0.09 : 0.045; key.intensity = d ? 0.9 : 2.1; ground.material.opacity = d ? 0.55 : 0.2; topM.color.set(d ? 0xdfe9ee : 0x9fb4be); },
      resize(w, h) { vw = w; vh = h; camera.aspect = w / h; const a = w / h; KF = a <= 1.25 ? KM : KD; camera.fov = a <= 1.25 ? lerp(34, 28, clamp((a - 0.5) / 0.6)) : lerp(46, 31, clamp((a - 1.05) / 0.7)); },
      update(dt, t, still) {
        tp = window.__p ?? readScroll(); prog = still ? tp : damp(prog, tp, 9, dt); const p = prog;
        if (!still) run += dt;
        sx = damp(sx, mx, 3, dt); sy = damp(sy, my, 3, dt);
        for (const m of [film, rollFilm, tpuM, finFilm]) m.userData.step(still ? 1 : dt);
        cam(p); const par = 1 - seg(p, 0.7, 0.8) * 0.5;
        camera.position.set(cp.x + sx * 0.7 * par, cp.y - sy * 0.4 * par, cp.z); camera.lookAt(ct);
        const sq = KF === KM ? clamp((vw / vh - 0.6) / 0.4) * (1 - seg(p, 0.02, 0.2)) : 0; // near-square windows: tuck the machine to the lower right
        camera.setViewOffset(vw, vh, (sf[0] - 0.24 * sq) * vw, (sf[1] - 0.02 * sq) * vh, vw, vh); camera.updateProjectionMatrix();
        tun.uShiftL.value.set(Math.sin(run * 0.16) * 1.6 + sx * 2.2 + p * 5, run * 0.22 - p * 7);

        const v = 0.42, oLine = 1 - seg(p, 0.2, 0.29);
        fade(line, oLine);
        if (oLine > 0) { wave(run); roll.rotation.x = run * v / R0; idlers.forEach((i) => (i.g.rotation.x = (-i.s * run * v) / i.r)); linerT.offset.y = run * v / 1.9; }
        // layers lift out of the running film
        const oS = seg(p, 0.21, 0.28) * (1 - seg(p, 0.68, 0.73)); fade(stack, oS);
        const shut = 1 - ease(seg(p, 0.61, 0.69));
        let y = 0; const gaps = [0.56, 0.52, 0.5];
        const op = [ease(seg(p, 0.29, 0.38)), ease(seg(p, 0.36, 0.45)), ease(seg(p, 0.43, 0.52))];
        const hy = [0, 0, 0, 0]; for (let i = 2; i >= 0; i--) { y += (gaps[2 - i] * op[i] * shut) + 0.035; hy[i] = y; }
        layers.forEach((l, i) => { l.position.y = hy[i] - 0.1 + lerp(0, 0.24, 1 - op[2]); l.rotation.y = 0.06 * Math.sin(run * 0.35 + i * 0.5) * op[0] * shut; });
        stack.rotation.y = lerp(-0.62, -0.25, ease(seg(p, 0.22, 0.4))) + (p - 0.45) * 0.5;
        ground.position.y = p > 0.2 ? lerp(-0.62, -0.42, seg(p, 0.2, 0.3)) : -0.62; if (p > 0.72) ground.position.y = -1.0;
        // finished roll
        const oF = seg(p, 0.7, 0.76); fade(fin, oF); fr.rotation.x = -(p - 0.7) * 6 + run * 0.12; fin.rotation.y = lerp(0.9, 0.0, easeOut(seg(p, 0.7, 0.88))); fin.position.y = lerp(0.5, 0, easeOut(seg(p, 0.7, 0.85)));
        const g = easeOut(seg(p, 0.84, 0.95)); dims[0].scale.x = Math.max(0.001, g); dims[1].position.x = (-W / 2) * g; dims[2].position.x = (W / 2) * g; dims.forEach((d) => (d.visible = g > 0.01));

        if (ui) {
          layers.forEach((l, i) => { va.set(-LW / 2, 0.02, LD / 2 * 0.2).applyMatrix4(l.matrixWorld).project(camera); anchors[i].x = (va.x * 0.5 + 0.5) * vw; anchors[i].y = (-va.y * 0.5 + 0.5) * vh; });
          ui.dispatchEvent(new CustomEvent("line", { detail: { p, op, shut, anchors } }));
        }
      },
    };
  });
}

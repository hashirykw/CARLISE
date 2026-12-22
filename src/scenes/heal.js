// Self-healing demo: brush marks on a body panel under clear PPF, closed by a pass of heat.
import { THREE, makeTunnel, gloss, mount, damp, lerp, clamp, reduce } from "./common.js";

export default function (host) {
  return mount(host, ({ small }) => {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60), tun = makeTunnel(); tun.uCeil.value = 4.2; tun.uYaw.value = 0.55;
    const PW = 11, PD = 6.4, TW = 2048, TH = 1192;
    const c = document.createElement("canvas"); c.width = TW; c.height = TH; const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, TW, TH);
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8; tex.generateMipmaps = true;
    // a bonnet-like pressing: crown, shoulder line and a soft vent recess
    const geo = new THREE.PlaneGeometry(PW, PD, 240, 150); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position;
    const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
    const height = (x, z) => { const crown = -0.024 * x * x - 0.034 * (z + 0.6) * (z + 0.6); const l1 = -0.95 + 0.07 * x + 0.02 * x * x, s1 = 0.16 * ss(-0.35, 0.6, z - l1); const l2 = 1.0 - 0.12 * x, s2 = -0.3 * ss(-0.1, 0.95, z - l2); return crown + s1 + s2; };
    for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i))); geo.computeVertexNormals();
    const paint = gloss(new THREE.MeshPhysicalMaterial({ color: 0x0a0b0d, metalness: 0.35, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.03 }), tun, { lamp: 1.1, soft: 0.05, peel: 0.0012, shift: 0x10151b });
    const U = { uMarks: { value: tex }, uHeat: { value: -9 }, uHeatK: { value: 0 }, uHealed: { value: -9 } };
    const prev = paint.onBeforeCompile; paint.onBeforeCompile = (s) => {
      prev(s); Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace("varying vec3 vWP;", "varying vec3 vWP; varying vec2 vMk;").replace("vec4 wpT", "vMk = uv; vec4 wpT");
      s.fragmentShader = s.fragmentShader.replace("varying vec3 vWP;", "varying vec3 vWP; varying vec2 vMk; uniform sampler2D uMarks; uniform float uHeat,uHeatK,uHealed;")
        .replace("outgoingLight+=vec3(1.,.985,.96)*L*F*20.;", `
          float mk=texture2D(uMarks,vMk).r; float gone=smoothstep(uHealed+.55,uHealed-.5,vWP.x); mk*=1.-gone;
          // fine scratches only light up around a reflected lamp, as they do on real paint
          float wideL=tubes(vWP,reflect(-Vw,Nw),1.5)*uLamp; float near=exp(-pow(max(0.,1.-dot(normalize(reflect(-Vw,Nw)),vec3(0.,1.,0.))),2.)*3.);
          outgoingLight+=vec3(1.,.985,.96)*L*F*20.*(1.-mk*.55);
          outgoingLight+=vec3(.93,.96,1.)*mk*(.13+.62*min(1.,wideL)+.1*near)*mix(.7,1.,uLamp);
          float hx=(vWP.x-uHeat)/.62; float hot=exp(-hx*hx)*uHeatK; outgoingLight+=vec3(1.,.26,.05)*hot*(.16+.25*F*4.)+vec3(1.,.5,.2)*hot*mk*.5;`);
    }; paint.customProgramCacheKey = () => "heal";
    const panel = new THREE.Mesh(geo, paint); scene.add(panel);

    const hair = (x0, y0, x1, y1, n = 15, sp = 46, a = 0.5) => {
      const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; g.globalCompositeOperation = "lighten"; g.lineCap = "round";
      for (let i = 0; i < n; i++) { if (bris[i].skip > Math.random()) continue; const o = (bris[i].o - 0.5) * sp; const v = Math.round(255 * a * bris[i].a); g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = bris[i].w; g.beginPath(); g.moveTo(x0 + nx * o, y0 + ny * o); g.lineTo(x1 + nx * o, y1 + ny * o); g.stroke(); }
    };
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const bris = Array.from({ length: 26 }, () => ({ o: rnd(), a: 0.12 + rnd() * rnd() * 0.88, w: 0.6 + rnd() * 0.9, skip: rnd() * 0.45 }));
        const preset = () => {
      // wash swirls: thousands of short arcs around a few centres, plus three hard brush strokes
      g.globalCompositeOperation = "lighten";
      for (const [cx, cy, rr, n] of [[0.44, 0.46, 330, 760], [0.6, 0.54, 300, 700], [0.31, 0.56, 260, 420], [0.74, 0.46, 230, 340]]) for (let i = 0; i < n; i++) {
        const r = Math.sqrt(rnd()) * rr + 6, a = rnd() * 6.28, l = (0.12 + rnd() * 0.5) * (120 / (r + 60)) + 0.05, v = Math.round((34 + rnd() * rnd() * 200) * (1 - 0.5 * r / rr));
        g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 0.7 + rnd() * 0.9; g.beginPath(); g.ellipse(cx * TW + (rnd() - 0.5) * 60, cy * TH + (rnd() - 0.5) * 50, r, r * 0.82, rnd() * 3, a, a + l); g.stroke();
      }
            tex.needsUpdate = true;
    };
    preset();

    const key = new THREE.DirectionalLight(0xffffff, 0.6); key.position.set(-3, 6, 3); scene.add(key);
    let w = 1, h = 1, run = 0, mx = 0, smx = 0, heat = window.__heat ?? -1, down = false, last = null, marks = true;
    const ray = new THREE.Raycaster(), v = new THREE.Vector2();
    const at = (e) => { const b = host.getBoundingClientRect(); v.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(v, camera); const k = ray.intersectObject(panel)[0]; return k ? [k.uv.x * TW, (1 - k.uv.y) * TH] : null; };
    const say = (s) => host.dispatchEvent(new CustomEvent("heal", { detail: s, bubbles: true }));
    host.addEventListener("pointerdown", (e) => { if (e.target.closest("button")) return; if (heat >= 0) return; const a = at(e); if (!a) return; down = true; last = a; host.setPointerCapture(e.pointerId); });
    host.addEventListener("pointermove", (e) => { const b = host.getBoundingClientRect(); mx = (e.clientX - b.left) / b.width - 0.5; if (!down) return; const a = at(e); if (a && last) { hair(last[0], last[1], a[0], a[1], 26, 56, 0.95); tex.needsUpdate = true; if (!marks) { marks = true; } say("marked"); if (reduce) ctl.once(); } last = a; });
    const up = () => { down = false; last = null; }; host.addEventListener("pointerup", up); host.addEventListener("pointercancel", up);
    const wipe = () => { g.globalCompositeOperation = "source-over"; g.fillStyle = "#000"; g.fillRect(0, 0, TW, TH); tex.needsUpdate = true; U.uHealed.value = -9; marks = false; };
    addEventListener("carlise:heat", () => { if (heat >= 0) return; if (reduce) { wipe(); ctl.once(); say("healed"); return; } heat = 0; say("heating"); });
    addEventListener("carlise:remark", () => { wipe(); preset(); marks = true; say("marked"); if (reduce) ctl.once(); });
    let ctl; queueMicrotask(() => (ctl = host.__scene));
    return {
      scene, camera, env: "dark",
      setTheme(t) { const d = t === "dark"; tun.uLamp.value = 1; tun.uGlow.value = 0.1; key.intensity = 0.5; },
      resize(a, b) { w = a; h = b; camera.aspect = a / b; camera.fov = clamp(30 * Math.sqrt(1.75 / (a / b)), 27, 40); camera.updateProjectionMatrix(); },
      update(dt, t, still) {
        if (!still) run += dt; smx = damp(smx, mx, 2.5, dt);
        camera.position.set(-0.9 + smx * 0.8, 2.55, 5.2); camera.lookAt(0.1, 0.18, -0.1);
        tun.uShiftL.value.set(Math.sin(run * 0.25) * 0.9 + smx * 1.6, run * 0.12);
        if (heat >= 0) {
          if (!still) heat += dt / 3.4; const x = lerp(-4.4, 4.6, clamp(heat)); U.uHeat.value = x; U.uHealed.value = x - 0.5; U.uHeatK.value = Math.min(1, heat * 8, (1.05 - heat) * 8);
          if (heat >= 1.05) { heat = -1; U.uHeatK.value = 0; wipe(); say("healed"); }
        }
      },
    };
  });
}

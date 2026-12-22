// The real Carlise coating hall as a room you can move through.
// The photograph is projected onto the walls, floor and ceiling it was taken in: each screen pixel is
// traced into that room from the current camera, then looked up in the photo from where the photo was taken.
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
const FS = `precision highp float;
uniform sampler2D T; uniform vec2 R; uniform vec3 C; uniform vec4 V; uniform vec4 X; uniform float A,D,E;
// photo space: 1200 x 800, vanishing point and focal length measured from the picture
const vec2 VP=vec2(1118.,395.); const float F=900.;
void main(){
  vec2 s=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/R;               // 0..1, y down
  vec2 q=V.xy+s*V.zw;                                             // photo pixel seen by a camera that never moved
  vec3 d=vec3((q-VP)/F,1.);                                       // ray, x right, y down, z along the hall
  float t=17.5-C.z;                                               // far end
  if(d.x<0.) t=min(t,(-1.-C.x)/d.x); else t=min(t,(.264-C.x)/max(d.x,1e-5));
  if(d.y>0.) t=min(t,(.89-C.y)/d.y); else t=min(t,(-.52-C.y)/min(d.y,-1e-5));
  vec3 p=C+d*t;
  vec2 u=(VP+p.xy/p.z*F); u=(u-X.xy)/X.zw; u.x=min(u.x,.9985);
  vec3 c=texture2D(T,u).rgb; c*=c;
  float l=dot(c,vec3(.2,.7,.1));
  // the ceiling lamps come on one after another, from the camera to the far end
  float z=p.z, w=A*21.-z; float on=smoothstep(0.,1.1,w);
  on*=1.-.5*step(.25,w)*step(w,.6)-.35*step(1.,w)*step(w,1.25);
  float front=exp(-w*w*.5)*step(A,.985);
  float lamp=smoothstep(.62,.95,l);
  vec3 off=c*vec3(.05,.062,.08);
  vec3 lit=c*(E+.12*front)+c*lamp*.35;
  c=mix(off,lit,on);
  c*=mix(vec3(.93,.98,1.06),vec3(1.),smoothstep(.0,.5,l));
  c=mix(c,vec3(.047,.06,.075)*E,(1.-exp(-z*.035))*.5);
  gl_FragColor=vec4(sqrt(max(c,0.)),1.);
}`;
export default function hall(host) {
  const cv = document.createElement("canvas"); cv.setAttribute("aria-hidden", "true");
  const gl = cv.getContext("webgl", { alpha: false, antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: !!window.__still }); if (!gl) return;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
  const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, "a"); gl.vertexAttribPointer(gl.getAttribLocation(P, "a"), 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(["R", "C", "V", "X", "A", "D", "E"].map((n) => [n, gl.getUniformLocation(P, n)]));
  const img = host.querySelector("img"); let ready = false, W = 0, H = 0, view = [0, 0, 1200, 800], crop = [0, 0, 1200, 800];
  const load = () => {
    // the phone file is the right-hand part of the same photograph
    crop = /x-hall-m/.test(img.currentSrc) ? [740, 0, 460, 800] : [0, 0, 1200, 800];
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    ready = true; fit();
  };
  const fit = () => {
    const r = host.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, r.width < 760 ? 1.4 : 1.6); if (!r.width) return; W = cv.width = Math.round(r.width * dpr); H = cv.height = Math.round(r.height * dpr); gl.viewport(0, 0, W, H);
    // cover the frame, holding the vanishing point near the right on wide screens and near the middle on tall ones
    const a = W / H, [cx, cy, cw, ch] = crop; let w = cw, h = cw / a; if (h > ch) { h = ch; w = h * a; }
    const px = a > 1 ? 1 : 0.95, x = Math.min(cx + cw - w, Math.max(cx, 1118 - w * px)), y = Math.min(cy + ch - h, Math.max(cy, 395 - h * 0.4)); view = [x, y, w, h];
  };
  let run = false, raf = 0, last = 0, t = 0, mx = 0, my = 0, sx = 0, sy = 0, sc = 0, ss = 0, A = reduce || window.__still ? 1 : 0;
  const draw = () => {
    const wide = W > H, z = 0.07 + 0.035 * Math.sin(t * 0.22) + ss * (wide ? 0.95 : 1.5);
    gl.uniform2f(U.R, W, H); gl.uniform4fv(U.V, view); gl.uniform4fv(U.X, crop);
    gl.uniform3f(U.C, -0.03 + sx * 0.05 - 0.012 * Math.sin(t * 0.31), sy * 0.03 + 0.008 * Math.sin(t * 0.27), z);
    gl.uniform1f(U.A, A); gl.uniform1f(U.E, document.documentElement.dataset.theme === "dark" ? 0.95 : 1.12); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const frame = (now) => {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; t += dt; if (A < 1) A = Math.min(1, A + dt / 2.6);
    const k = 1 - Math.exp(-3.2 * dt); sx += (mx - sx) * k; sy += (my - sy) * k; ss += (sc - ss) * (1 - Math.exp(-7 * dt)); if (ready) draw(); if (run && !document.hidden) raf = requestAnimationFrame(frame);
  };
  const go = () => { if (!raf && run && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const box = host.closest("[data-hero]") || host; let top = 0, len = 1;
  const measure = () => { const r = box.getBoundingClientRect(); top = r.top + scrollY; len = Math.max(1, box === host ? r.height * 2 : r.height - innerHeight * 0.4); };
  const scroll = () => { sc = Math.min(1, Math.max(0, (scrollY - top) / len)); };
  const start = () => {
    load(); host.append(cv); measure(); scroll(); ss = sc; draw(); requestAnimationFrame(() => host.classList.add("is-live"));
    new ResizeObserver(() => { fit(); measure(); scroll(); draw(); }).observe(host); addEventListener("carlise:theme", draw);
    if (window.__still || reduce) { host.__draw = (o = {}) => { A = o.A ?? A; ss = o.s ?? ss; draw(); }; return; }
    addEventListener("scroll", scroll, { passive: true }); if (matchMedia("(pointer:fine)").matches) addEventListener("pointermove", (e) => { mx = Math.min(0, (e.clientX / innerWidth - 0.75)) * 1.4; my = e.clientY / innerHeight - 0.5; }, { passive: true });
    new IntersectionObserver(([e]) => { run = e.isIntersecting; go(); }).observe(host); document.addEventListener("visibilitychange", go);
  };
  cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); host.classList.remove("is-live"); run = false; });
  img.complete && img.naturalWidth ? start() : img.addEventListener("load", start, { once: true });
}

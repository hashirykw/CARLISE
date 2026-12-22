// Export routes from Qingyuan on a dotted globe.
import { THREE, mount, damp, drag, clamp } from "./common.js";
import LAND from "./globe-land.json";
const D = Math.PI / 180, V = (la, lo, r = 1) => new THREE.Vector3(Math.cos(la * D) * Math.cos(lo * D), Math.sin(la * D), -Math.cos(la * D) * Math.sin(lo * D)).multiplyScalar(r);

export default function (host) {
  const pins = JSON.parse(host.dataset.pins), labels = [...host.querySelectorAll("[data-pin]")];
  return mount(host, ({ small }) => {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 0.1, 40), world = new THREE.Group(); scene.add(world);
    const sm = new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } }, vertexShader: "varying vec3 n,v; void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}", fragmentShader: "varying vec3 n,v; uniform vec3 a,b; void main(){float f=1.-max(dot(n,v),0.); float l=clamp(dot(n,normalize(vec3(-.5,.8,.6))),0.,1.); vec3 c=mix(a,b,pow(f,2.2)*.9)+l*l*.05; gl_FragColor=vec4(c,1.); \n#include <colorspace_fragment>\n}" });
    world.add(new THREE.Mesh(new THREE.SphereGeometry(0.995, 72, 54), sm));
    const pts = []; let s = 3; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < LAND.length; i += 2) if (rnd() < Math.cos(LAND[i] * D) * (small ? 0.8 : 1)) pts.push(V(LAND[i], LAND[i + 1], 1.002));
    const dm = new THREE.MeshBasicMaterial({ color: 0x888888 }), dots = new THREE.InstancedMesh(new THREE.CircleGeometry(small ? 0.0074 : 0.0062, 7), dm, pts.length), o = new THREE.Object3D();
    pts.forEach((p, i) => { o.position.copy(p); o.lookAt(p.clone().multiplyScalar(2)); o.updateMatrix(); dots.setMatrixAt(i, o.matrix); }); world.add(dots);
    const hq = pins[0], A = V(hq.lat, hq.lng), routes = [];
    pins.slice(1).forEach((p, i) => {
      const B = V(p.lat, p.lng), an = A.angleTo(B), q = []; for (let k = 0; k <= 64; k++) { const t = k / 64; q.push(A.clone().multiplyScalar(Math.sin((1 - t) * an) / Math.sin(an)).add(B.clone().multiplyScalar(Math.sin(t * an) / Math.sin(an))).multiplyScalar(1 + (0.03 + an * 0.2) * Math.sin(Math.PI * t))); }
      const m = new THREE.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 }, d: { value: 0 }, o: { value: i * 0.19 }, c: { value: new THREE.Color(0xd60826) }, h: { value: new THREE.Color(0xffffff) } }, vertexShader: "varying float u; void main(){u=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying float u; uniform float t,d,o; uniform vec3 c,h; void main(){ if(u>d) discard; float p=exp(-pow((fract(t*.28+o)-u)*11.,2.)); gl_FragColor=vec4(mix(c,h,p*.85),.72+p*.28); \n#include <colorspace_fragment>\n}" });
      world.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 80, 0.0044, 6), m)); routes.push(m);
    });
    const red = new THREE.MeshBasicMaterial({ color: 0xd60826 });
    const marks = pins.map((p, i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(i ? 0.013 : 0.02, 24), red); m.position.copy(V(p.lat, p.lng, 1.006)); m.lookAt(m.position.clone().multiplyScalar(2)); world.add(m); return m; });
    const d = drag(host, { min: -1.4, max: 1.4, k: 0.004 }); let w = 1, h = 1, run = 0, dr = 0; const v = new THREE.Vector3(), n = new THREE.Vector3();
    return {
      scene, camera,
      setTheme(t) { const k = t === "dark"; sm.uniforms.a.value.set(k ? 0x101214 : 0xffffff); sm.uniforms.b.value.set(k ? 0x33373c : 0xc9ccd0); dm.color.set(k ? 0x7b8087 : 0x9a9fa6); routes.forEach((r) => r.uniforms.h.value.set(k ? 0xffffff : 0x3b0008)); },
      resize(a, b) { w = a; h = b; camera.aspect = a / b; camera.updateProjectionMatrix(); },
      update(dt, t, still) {
        if (!still) run += dt; dr = still ? 1 : Math.min(1.02, dr + dt * 0.5); d.x = damp(d.x, d.tx, 6, dt); d.y = damp(d.y, d.ty, 6, dt);
        world.rotation.set(0.3 + d.y, -((w / h > 1.05 ? 76 : 97) + 90) * D + d.x + Math.sin(run * 0.12) * 0.09, 0); world.updateMatrixWorld();
        camera.position.set(0, 0.02, w / h > 1 ? 5.45 : 4.85 / Math.max(0.72, w / h)); camera.lookAt(0, 0.02, 0);
        routes.forEach((r) => { r.uniforms.t.value = run; r.uniforms.d.value = dr; });
        marks.forEach((m, i) => { const l = labels[i]; if (!l) return; m.getWorldPosition(v); n.copy(v).normalize(); const f = n.dot(n.set(camera.position.x - v.x, camera.position.y - v.y, camera.position.z - v.z).normalize()); m.getWorldPosition(v); const facing = v.clone().normalize().dot(camera.position.clone().sub(v).normalize()); v.project(camera); l.style.transform = `translate(${((v.x + 1) / 2) * w}px,${((1 - v.y) / 2) * h}px)`; l.style.opacity = clamp(facing * 5 - 0.3); });
      },
    };
  });
}

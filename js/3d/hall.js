import"./chunk-WOT6VMZA.js";var B=matchMedia("(prefers-reduced-motion: reduce)").matches,W="attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}",H=`precision highp float;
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
}`;function k(a){let o=document.createElement("canvas");o.setAttribute("aria-hidden","true");let e=o.getContext("webgl",{alpha:!1,antialias:!1,powerPreference:"high-performance",preserveDrawingBuffer:!!window.__still});if(!e)return;let y=(t,r)=>{let n=e.createShader(t);if(e.shaderSource(n,r),e.compileShader(n),!e.getShaderParameter(n,e.COMPILE_STATUS))throw Error(e.getShaderInfoLog(n));return n},i=e.createProgram();e.attachShader(i,y(e.VERTEX_SHADER,W)),e.attachShader(i,y(e.FRAGMENT_SHADER,H)),e.linkProgram(i),e.useProgram(i),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.bindAttribLocation(i,0,"a"),e.vertexAttribPointer(e.getAttribLocation(i,"a"),2,e.FLOAT,!1,0,0);let c=Object.fromEntries(["R","C","V","X","A","D","E"].map(t=>[t,e.getUniformLocation(i,t)])),l=a.querySelector("img"),b=!1,f=0,h=0,L=[0,0,1200,800],g=[0,0,1200,800],G=()=>{g=/x-hall-m/.test(l.currentSrc)?[740,0,460,800]:[0,0,1200,800],e.bindTexture(e.TEXTURE_2D,e.createTexture()),e.texImage2D(e.TEXTURE_2D,0,e.RGB,e.RGB,e.UNSIGNED_BYTE,l);for(let[t,r]of[[e.TEXTURE_MIN_FILTER,e.LINEAR],[e.TEXTURE_MAG_FILTER,e.LINEAR],[e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE],[e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE]])e.texParameteri(e.TEXTURE_2D,t,r);b=!0,C()},C=()=>{let t=a.getBoundingClientRect(),r=Math.min(devicePixelRatio||1,innerWidth<760?1.2:1.75);if(!t.width)return;f=o.width=Math.round(t.width*r),h=o.height=Math.round(t.height*r),e.viewport(0,0,f,h);let n=f/h,[z,V,T,M]=g,x=T,d=T/n;d>M&&(d=M,x=d*n);let q=n>1?1:.95,N=Math.min(z+T-x,Math.max(z,1118-x*q)),O=Math.min(V+M-d,Math.max(V,395-d*.4));L=[N,O,x,d]},v=!1,p=0,w=0,E=0,F=0,S=0,A=0,R=0,_=0,s=0,m=B||window.__still?1:0,u=()=>{let t=f>h,r=.07+.035*Math.sin(E*.22)+s*(t?.95:1.5);e.uniform2f(c.R,f,h),e.uniform4fv(c.V,L),e.uniform4fv(c.X,g),e.uniform3f(c.C,-.03+A*.05-.012*Math.sin(E*.31),R*.03+.008*Math.sin(E*.27),r),e.uniform1f(c.A,m),e.uniform1f(c.E,document.documentElement.dataset.theme==="dark"?.95:1.12),e.drawArrays(e.TRIANGLES,0,3)},P=t=>{p=0;let r=Math.min(.05,(t-w)/1e3||.016);w=t,E+=r,m<1&&(m=Math.min(1,m+r/2.6));let n=1-Math.exp(-3.2*r);A+=(F-A)*n,R+=(S-R)*n,s+=(_-s)*(1-Math.exp(-7*r)),b&&u(),v&&!document.hidden&&(p=requestAnimationFrame(P))},D=()=>{!p&&v&&!document.hidden&&(w=performance.now(),p=requestAnimationFrame(P))},X=a.closest("[data-hero]")||a,I=()=>{let t=X.getBoundingClientRect();_=Math.min(1,Math.max(0,-t.top/Math.max(1,X===a?t.height*2:t.height-innerHeight*.4)))},U=()=>{if(G(),a.append(o),I(),s=_,u(),requestAnimationFrame(()=>a.classList.add("is-live")),new ResizeObserver(()=>{C(),u()}).observe(a),addEventListener("carlise:theme",u),window.__still||B){a.__draw=(t={})=>{m=t.A??m,s=t.s??s,u()};return}addEventListener("scroll",I,{passive:!0}),matchMedia("(pointer:fine)").matches&&addEventListener("pointermove",t=>{F=Math.min(0,t.clientX/innerWidth-.75)*1.4,S=t.clientY/innerHeight-.5},{passive:!0}),new IntersectionObserver(([t])=>{v=t.isIntersecting,D()}).observe(a),document.addEventListener("visibilitychange",D)};o.addEventListener("webglcontextlost",t=>{t.preventDefault(),a.classList.remove("is-live"),v=!1}),l.complete&&l.naturalWidth?U():l.addEventListener("load",U,{once:!0})}export{k as default};

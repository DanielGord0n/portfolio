// A wall of metal pins. Each pin is one number from a height map (media/wall/shapes.png); moving the numbers moves the pins.
// Plain WebGL2, no library. Draws only while something moves.
const N = 144;
export const SHAPES = ['logo', 'telltours', 'guidepoint', 'recivity', 'avatars', 'records'];

const FIELD = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D map; uniform vec2 grid, at, ptr; uniform float from, to, t, press, calm, time; out vec4 o;
float shape(ivec2 p, float i){ if(any(lessThan(p,ivec2(0)))||any(greaterThanEqual(p,ivec2(${N})))) return 0.; return texelFetch(map, ivec2(p.x+int(i)*${N}, p.y), 0).r; }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
void main(){
  ivec2 c = ivec2(gl_FragCoord.xy); vec2 p = vec2(c); ivec2 s = c - ivec2(at);
  float d = length(p - at - ${N / 2}.) / ${N}.;
  float k = clamp((t*1.55 - d*.55 - hash(p)*.12) / .8, 0., 1.);
  k = k<1. ? 1. - pow(1.-k, 3.)*cos(k*7.) : 1.;
  float h = mix(shape(s,from), shape(s,to), k);
  float swell = (sin(p.x*.045+p.y*.03)+sin(p.x*.021-p.y*.052+1.7))*.25+.5;
  h = max(h, 0.) + swell*.085*(1.-smoothstep(0.,.2,h));
  float q = length(p-ptr); h += press*.42*exp(-q*q/70.)*(1.-h*.75);
  o = vec4(h*.5,0,0,1);
}`;
const VERT = `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec3 v; layout(location=1) in vec3 n;
uniform sampler2D field; uniform mat4 vp; uniform vec2 grid; uniform float deep; uniform ivec3 org; uniform ivec4 skip;
out vec3 P, Nn; out float H, Z; flat out vec2 C;
void main(){
  ivec2 id = org.xy + ivec2(gl_InstanceID % org.z, gl_InstanceID / org.z); vec2 c = vec2(id);
  if (all(greaterThanEqual(id, skip.xy)) && all(lessThan(id, skip.zw))) { gl_Position = vec4(2,2,2,1); return; }
  H = texelFetch(field, ivec2(c), 0).r*2.; C = c; Z = v.z;
  P = vec3(c.x - grid.x*.5 + v.x, grid.y*.5 - c.y + v.y, H*deep + v.z); Nn = n;
  gl_Position = vp * vec4(P,1.);
}`;
const FRAG = `#version 300 es
precision highp float; precision highp sampler2D;
in vec3 P, Nn; in float H, Z; flat in vec2 C; out vec4 o;
uniform sampler2D field; uniform vec2 grid, focus; uniform vec3 eye, sun; uniform float deep, day;
float ht(vec2 xy){ return texture(field, vec2(xy.x+grid.x*.5+.5, grid.y*.5-xy.y+.5)/grid).r*2.*deep; }
float box(vec3 d, vec3 c, vec3 u, vec3 v, vec2 s, float e){ float k=dot(d,c); if(k<=0.) return 0.; vec3 q=d/k; vec2 a=abs(vec2(dot(q,u),dot(q,v)))-s; return smoothstep(e,-e,max(a.x,a.y)); }
vec3 env(vec3 d){
  vec3 c = mix(vec3(.012,.018,.015), vec3(.42,.45,.44), day) * (1.+.7*d.y);
  float key = box(d, normalize(vec3(-.55,.75,.62)), normalize(vec3(.75,.55,0.)), normalize(vec3(-.34,.46,-.86)), vec2(.62,.26), .10);
  float rim = box(d, normalize(vec3(.95,.05,.42)), vec3(0,1,0), normalize(vec3(-.42,0,.95)), vec2(.9,.10), .07);
  float low = box(d, normalize(vec3(-.2,-.9,.35)), vec3(1,0,0), normalize(vec3(0,.35,.9)), vec2(1.1,.12), .12);
  c += key*mix(vec3(3.1,3.2,3.1),vec3(1.7),day) + rim*mix(vec3(1.0,1.5,1.25),vec3(1.),day) + low*mix(vec3(.10,.34,.22),vec3(.5),day);
  return c;
}
void main(){
  vec3 v = normalize(eye-P), pn = normalize(Nn);
  // the shape as a whole catches the light too, not only each pin
  vec2 g = vec2(ht(C.xy*vec2(1,-1)+vec2(-grid.x*.5+1.5,grid.y*.5))-ht(C.xy*vec2(1,-1)+vec2(-grid.x*.5-1.5,grid.y*.5)), ht(C.xy*vec2(1,-1)+vec2(-grid.x*.5,grid.y*.5+1.5))-ht(C.xy*vec2(1,-1)+vec2(-grid.x*.5,grid.y*.5-1.5)))/3.;
  vec3 big = normalize(vec3(-g*mix(1.,.0,smoothstep(1.2,2.6,length(g))),1.));
  vec3 n = normalize(pn*vec3(.8,.8,1.) + (big-vec3(0,0,1))*1.1), r = reflect(-v,n);
  float form = mix(max(dot(big,sun),0.)/max(sun.z,.1), 1., .12);
  float own = H*deep;
  // light blocked by taller neighbours
  float sh = 1.; vec3 q = P + n*.12;
  for(int i=1;i<=14;i++){ float s=float(i)*.95; vec3 w=q+sun*s; sh=min(sh, 1.-smoothstep(-.3,1.3,ht(w.xy)-w.z)); }
  float ao = 0.; for(int i=0;i<8;i++){ float a=float(i)*.785; for(int j=1;j<=2;j++){ float s=float(j)*1.6; ao += clamp((ht(P.xy+vec2(cos(a),sin(a))*s)-P.z)/(s*1.5)+.12,0.,1.);} }
  ao = 1.-ao/16.; ao*=ao;
  float side = smoothstep(-.2,-3.2,Z);              // down between the pins
  float up = smoothstep(.10,.34,H);
  vec3 metal = mix(mix(vec3(.012,.062,.040),vec3(.84,.87,.86),up), mix(vec3(.80,.83,.815),vec3(.006,.105,.062),up), day);
  float f = pow(1.-max(dot(n,v),0.),5.);
  vec3 F = metal + (1.-metal)*f*.6;
  float dif = max(dot(n,sun),0.)*sh;
  vec3 c = (env(r)*.6+env(reflect(-v,big))*.55)*F*mix(.3,1.,sh)*ao*mix(.35,1.,form*form) + metal*dif*mix(.75,.62,day)*form + metal*ao*mix(.05,.30,day);
  c *= mix(1.,mix(.18,.45,day),side);
  float far = length((P.xy-focus)/vec2(grid.x*.62,grid.y*.72)); c *= mix(1., mix(.16,.90,day), smoothstep(.30,1.05,far));
  c = c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
  o = vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);
}`;

const pin = (seg, k = 1) => { // a round pin with a domed top
  const R = .44 * k, prof = [[R, -19, 1, 0], [R, -.16, 1, 0], [R * .93, -.03, .72, .69], [R * .62, .10, .34, .94], [0, .16, 0, 1]], v = [], ix = [];
  for (const [r, z, nr, nz] of prof) for (let i = 0; i < seg; i++) { const a = i / seg * 6.28319; v.push(Math.cos(a) * r, Math.sin(a) * r, z, Math.cos(a) * nr, Math.sin(a) * nr, nz); }
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg; ix.push(a, b, a + seg); if (j < prof.length - 2) ix.push(b, b + seg, a + seg); }
  return [new Float32Array(v), new Uint16Array(ix)];
};
const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const viewProj = (eye, look, fov, asp) => {
  const z = norm(sub(eye, look)), x = norm(cross([0, 1, 0], z)), y = cross(z, x), f = 1 / Math.tan(fov / 2), n = 20, r = 4000, A = (r + n) / (n - r), B = 2 * r * n / (n - r);
  const V = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1], P = [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, A, -1, 0, 0, B, 0], o = [];
  for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) { let s = 0; for (let k = 0; k < 4; k++) s += P[k * 4 + i] * V[c * 4 + k]; o.push(s); }
  return o;
};

export async function wall(canvas, { src, still = false, onslow }) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no webgl2');
  const im = new Image(); im.src = src; await im.decode();
  const prog = (a, b) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); } gl.linkProgram(p); return { p, u: (n) => gl.getUniformLocation(p, n) }; };
  const A = prog(`#version 300 es\nvoid main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0,1); }`, FIELD), B = prog(VERT, FRAG);
  const tex = (f) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const map = tex(gl.NEAREST); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
  const field = tex(gl.LINEAR), fb = gl.createFramebuffer(), empty = gl.createVertexArray();
  const small = matchMedia('(max-width: 900px)').matches;
  const mesh = (seg, k) => { // full pins where the shape is, simpler ones around it
    const [vs, ix] = pin(seg, k), a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, vs, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); return [a, ix.length];
  };
  const fine = mesh(small ? 8 : 10), rough = mesh(6, 1.06);

  const day = matchMedia('(prefers-color-scheme: light)'), sun = norm([-.52, .62, .70]), deep = 17;
  let W, H, gw, gh, at, focus, dist, tall, raf = 0, last = 0;
  const s = { from: 0, to: 0, t: 1, press: 0, wantPress: 0, px: -999, py: -999, tx: 0, ty: 0, cx: 0, cy: 0 };
  const FOV = .42;
  const size = () => {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, small ? 2 : 1.5); W = canvas.width = Math.round(r.width * dpr); H = canvas.height = Math.round(r.height * dpr);
    tall = r.width < 901; const asp = W / H;
    const viewH = tall ? Math.max(168 / asp, 313) : Math.max(196, 320 / asp); dist = viewH / 2 / Math.tan(FOV / 2);
    gw = Math.ceil(viewH * asp * (tall ? 1.35 : 1.22)) + 14; gh = Math.ceil(viewH * (tall ? 1.35 : 1.22)) + 10;
    at = tall ? [Math.round((gw - N) / 2), Math.round(gh / 2 - viewH * .5 + 14)] : [Math.round(gw / 2 + viewH * asp * .5 - N - viewH * asp * .045), Math.round(gh / 2 - viewH * .5 + 11)];
    focus = [at[0] + N / 2 - gw / 2, gh / 2 - at[1] - N / 2];
    gl.bindTexture(gl.TEXTURE_2D, field); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gw, gh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, field, 0); wake();
  };
  const camera = () => { const e = [focus[0] * .0 - dist * .24 + s.cx * 14, -dist * .16 + s.cy * 10, dist * .955]; return [e, viewProj(e, [0, 0, 0], FOV, W / H)]; };
  const draw = () => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, gw, gh); gl.disable(gl.DEPTH_TEST); gl.useProgram(A.p); gl.bindVertexArray(empty); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, map);
    gl.uniform2f(A.u('grid'), gw, gh); gl.uniform2f(A.u('at'), ...at); gl.uniform2f(A.u('ptr'), s.px, s.py); gl.uniform1f(A.u('from'), s.from); gl.uniform1f(A.u('to'), s.to); gl.uniform1f(A.u('t'), s.t); gl.uniform1f(A.u('press'), s.press);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.clearColor(...(day.matches ? [.875, .89, .882] : [.024, .039, .031]), 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(B.p); gl.bindTexture(gl.TEXTURE_2D, field); const [e, m] = camera();
    gl.uniformMatrix4fv(B.u('vp'), false, m); gl.uniform2f(B.u('grid'), gw, gh); gl.uniform2f(B.u('focus'), ...focus); gl.uniform3f(B.u('eye'), ...e); gl.uniform3f(B.u('sun'), ...sun); gl.uniform1f(B.u('deep'), deep); gl.uniform1f(B.u('day'), day.matches ? 1 : 0);
    const part = ([a, n], x, y, w, h, ...skip) => { gl.bindVertexArray(a); gl.uniform3i(B.u('org'), x, y, w); gl.uniform4i(B.u('skip'), ...skip); gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0, w * h); };
    const y1 = tall ? Math.round(gh * .68) : gh, x0 = tall ? 0 : Math.round(gw * .22), y0 = Math.max(0, at[1]); // the far left is hidden behind the text
    part(fine, at[0], y0, N, at[1] + N - y0, 0, 0, 0, 0); part(rough, x0, 0, gw - x0, y1, at[0], y0, at[0] + N, at[1] + N);
  };
  let cost = 16, n = 0, prev = 0, busy0 = false;
  const tick = (now) => {
    if (s.dead) return;
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    s.t = Math.min(1, s.t + dt / 1.5); if (busy0 && dt > .001) { cost = cost * .85 + (now - prev) * .15; if (++n > 14 && cost > 70) { s.dead = 1; onslow?.(); return; } } prev = now; s.press += (s.wantPress - s.press) * Math.min(1, dt * 7); s.cx += (s.tx - s.cx) * Math.min(1, dt * 4); s.cy += (s.ty - s.cy) * Math.min(1, dt * 4);
    draw();
    const busy = s.t < 1 || Math.abs(s.press - s.wantPress) > .004 || Math.abs(s.tx - s.cx) + Math.abs(s.ty - s.cy) > .004;
    busy0 = busy; raf = busy ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => { if (!raf) { busy0 = false; last = performance.now(); raf = requestAnimationFrame(tick); } };
  new ResizeObserver(size).observe(canvas); day.addEventListener('change', wake); size();
  return {
    show(name) { const i = SHAPES.indexOf(name); if (i === s.to) return; s.from = s.t > .5 ? s.to : s.from; s.to = i; s.t = still ? 1 : 0; wake(); },
    point(x, y) { // 0..1 across the canvas
      s.tx = x - .5; s.ty = .5 - y; const [e] = camera(), z = norm(e), X = norm(cross([0, 1, 0], z)), Y = cross(z, X), k = Math.tan(FOV / 2), a = (x * 2 - 1) * k * W / H, b = (1 - y * 2) * k;
      const d = z.map((v, i) => -v + X[i] * a + Y[i] * b), u = -e[2] / d[2]; s.px = e[0] + d[0] * u + gw / 2; s.py = gh / 2 - e[1] - d[1] * u; s.wantPress = 1; wake();
    },
    leave() { s.wantPress = 0; s.tx = s.ty = 0; wake(); },
  };
}

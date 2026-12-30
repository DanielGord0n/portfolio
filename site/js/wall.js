// A wall of metal pins. Each pin is one number from a height map (media/wall/shapes.png); moving the numbers moves the pins.
// Two more squares, live0 and live1, are filled by the demos. Plain WebGL2, no library. Draws only while something moves.
import { webgl2 } from './gl.js?v=28';
export const N = 144;
export const SHAPES = ['logo', 'telltours', 'guidepoint', 'recivity', 'avatars', 'records', 'cloud', 'bird', 'pill', 'medal', 'palette', 'house', 'crown', 'browser', 'boat', 'file', 'live0', 'live1'];
const LIVE = SHAPES.length - 2;

const FIELD = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D map, ink; uniform vec2 grid, at, ptr; uniform vec3 drop; uniform float from, to, t, press, mouth, turn, open, zoom; out vec4 o;
vec2 shape(ivec2 p, float i){ if(any(lessThan(p,ivec2(0)))||any(greaterThanEqual(p,ivec2(${N})))) return vec2(0,1); return texelFetch(map, ivec2(p.x+int(i)*${N}, p.y), 0).rg; }
vec2 sampleShape(vec2 p, float i){
  if (i == 4.) { // the head: the jaw drops and the lips part
    float y = p.y - 100., jaw = smoothstep(-.5, 2., y) * (1.-smoothstep(22., 34., y)) * (1.-smoothstep(24., 38., abs(p.x-72.)));
    vec2 h = shape(ivec2(round(vec2(p.x, p.y - mouth*4.*jaw))), i); float w = (p.x-72.)/(13.5-mouth*2.5), v = (y-mouth*1.9)/(.6+mouth*2.6);
    return h * (1. - mouth*vec2(.42,.8)*smoothstep(1.15,.55,length(vec2(w,v))));
  }
  if (i == 3.) { // the vault: the wheel turns, then the door swings on its left side and the papers inside show
    vec2 q = p - 71.5; float r = length(q);
    if (r < 61.) {
      float k = 1.-open*.86; vec2 a = q; q.x = (q.x+61.)/k-61.;
      if (length(q) > 61.) {
        vec2 b = abs(a-vec2(9.,0.)); float y = a.y+30.; bool page = b.x<25. && b.y<33. && !(a.x-9.>13. && a.y<-21.);
        bool ink = b.x<18. && ((y>6. && y<11. && a.x<6.) || (y>17. && y<54. && mod(y-17.,7.)<3. && !(y>50. && a.x>12.)));
        return vec2(page ? (ink ? .22 : .62) : 0., 1.);
      }
      if (length(q) < 38.) { float c = cos(turn), s = sin(turn); q = mat2(c,-s,s,c)*q; }
      vec2 h = shape(ivec2(round(q+71.5)), i); return vec2(mix(h.x, .8, smoothstep(.3,.8,open)), h.y);
    }
  }
  return shape(ivec2(p), i);
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
void main(){
  ivec2 c = ivec2(gl_FragCoord.xy); vec2 p = vec2(c); vec2 s = floor((p - at)*zoom + .5);
  float d = length((p - at)*zoom - ${N / 2}.) / ${N}.;
  float k = clamp((t*1.55 - d*.55 - hash(p)*.12) / .8, 0., 1.);
  k = k<1. ? 1. - pow(1.-k, 3.)*cos(k*7.) : 1.;
  vec2 m = mix(sampleShape(s,from), sampleShape(s,to), k); float h = m.x;
  float swell = (sin(p.x*.045+p.y*.03)+sin(p.x*.021-p.y*.052+1.7))*.25+.5;
  h = max(h, 0.) + swell*.085*(1.-smoothstep(0.,.2,h));
  float q = length(p-ptr); h += press*.42*exp(-q*q/70.)*(1.-h*.75);
  float w = length(p-drop.xy)-drop.z*78., ring = exp(-w*w/26.)*exp(-drop.z*1.5)*step(.001,drop.z); h += ring*.5*(1.-h*.4);
  float w2 = texelFetch(ink, c, 0).r; h += smoothstep(0.,.6,w2)*.46*(1.-h*.7);
  o = vec4(h*.5,clamp(m.y,0.,1.),clamp(ring+press*.35*exp(-q*q/34.)+smoothstep(.55,1.,w2)*.8,0.,1.),1);
}`;
const VERT = `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec3 v; layout(location=1) in vec3 n;
uniform sampler2D field; uniform mat4 vp; uniform vec2 grid; uniform float deep; uniform ivec3 org; uniform ivec4 skip;
out vec3 P, Nn; out float H, Z, T, Hot; flat out vec2 C;
void main(){
  ivec2 id = org.xy + ivec2(gl_InstanceID % org.z, gl_InstanceID / org.z); vec2 c = vec2(id);
  if (all(greaterThanEqual(id, skip.xy)) && all(lessThan(id, skip.zw))) { gl_Position = vec4(2,2,2,1); return; }
  vec3 f = texelFetch(field, ivec2(c), 0).rgb; H = f.r*2.; Hot = f.b; T = f.g; C = c; Z = v.z;
  P = vec3(c.x - grid.x*.5 + v.x, grid.y*.5 - c.y + v.y, H*deep + v.z); Nn = n;
  gl_Position = vp * vec4(P,1.);
}`;
const FRAG = `#version 300 es
precision highp float; precision highp sampler2D;
in vec3 P, Nn; in float H, Z, T, Hot; flat in vec2 C; out vec4 o;
uniform sampler2D field; uniform vec2 grid, focus; uniform vec3 eye, sun; uniform float deep, day;
float ht(vec2 xy){ return texture(field, vec2(xy.x+grid.x*.5+.5, grid.y*.5-xy.y+.5)/grid).r*2.*deep; }
float box(vec3 d, vec3 c, vec3 u, vec3 v, vec2 s, float e){ float k=dot(d,c); if(k<=0.) return 0.; vec3 q=d/k; vec2 a=abs(vec2(dot(q,u),dot(q,v)))-s; return smoothstep(e,-e,max(a.x,a.y)); }
vec3 env(vec3 d){
  vec3 c = mix(vec3(.05,.085,.068), vec3(.42,.45,.44), day) * (1.+.7*d.y);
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
  vec3 metal = mix(mix(vec3(.0075,.082,.044),vec3(.84,.87,.86),up), mix(vec3(.80,.83,.815),vec3(.006,.105,.062),up), day);
  metal = mix(metal, mix(metal*mix(.05,1.,T), mix(vec3(.003,.04,.024), vec3(.60,.69,.65), T), day), up*smoothstep(1.,.955,T));
  float f = pow(1.-max(dot(n,v),0.),5.);
  vec3 F = metal + (1.-metal)*f*.6;
  float dif = max(dot(n,sun),0.)*sh;
  vec3 c = (env(r)*.6+env(reflect(-v,big))*.55)*F*mix(.3,1.,sh)*ao*mix(.35,1.,form*form) + metal*dif*mix(.75,.62,day)*form + metal*ao*mix(.34,.30,day);
  c *= mix(1.,mix(.34,.45,day),side);
  float far = length((P.xy-focus)/vec2(grid.x*.62,grid.y*.72)); c *= mix(1., mix(.62,.90,day), smoothstep(.30,1.05,far));
  c += Hot*mix(vec3(1.,.42,.07)*1.1*(.35+.65*ao), vec3(.9,.34,.03)*.55, day)*mix(1.,.25,side);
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

export async function wall(cv, { src, still = false, onslow, solo = false, fill = false, wide = 9, shape = 'logo', fit }) {
  const gl = webgl2(cv, { antialias: true, alpha: false });
  if (!gl) throw new Error('no webgl2');
  const im = new Image(); im.src = src; await im.decode();
  const made = [], prog = (a, b) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); } gl.linkProgram(p); made.push(p); return { p, u: (n) => gl.getUniformLocation(p, n) }; };
  const A = prog(`#version 300 es\nvoid main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0,1); }`, FIELD), B = prog(VERT, FRAG); const later = gl.getExtension('KHR_parallel_shader_compile'); for (const p of made) { while (later && !gl.isContextLost() && !gl.getProgramParameter(p, later.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 20)); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) || gl.getAttachedShaders(p).map((h) => gl.getShaderInfoLog(h)).join(' ')); } // the page stays free while the graphics card gets ready
  const tex = (f) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const map = tex(gl.NEAREST); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N * SHAPES.length, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, im);
  const live = [0, 1].map(() => ({ now: new Float32Array(N * N), want: new Float32Array(N * N), px: new Uint8Array(N * N * 4), busy: false, set: false }));
  const flow = (k) => { let far = false; live.forEach((l, i) => { if (!l.busy) return; let m = 0; for (let j = 0; j < N * N; j++) { const g = l.want[j] - l.now[j]; if (g) { l.now[j] += Math.abs(g) < .004 ? g : g * k; m = Math.max(m, Math.abs(g)); } const o = j * 4; l.px[o] = l.now[j] * 255; l.px[o + 1] = l.now[j] < .5 && l.now[j] > .1 ? 150 : 255; } gl.bindTexture(gl.TEXTURE_2D, map); gl.texSubImage2D(gl.TEXTURE_2D, 0, (LIVE + i) * N, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, l.px); l.busy = m > .004; far ||= l.busy; }); return far; };
  const ink = tex(gl.NEAREST); let trail = null, wet = 0, pen = null;
  const field = tex(gl.LINEAR), fb = gl.createFramebuffer(), empty = gl.createVertexArray();
  const small = matchMedia('(max-width: 900px)').matches;
  const mesh = (seg, k) => { // full pins where the shape is, simpler ones around it
    const [vs, ix] = pin(seg, k), a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, vs, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); return [a, ix.length];
  };
  const fine = mesh(small ? 8 : 10), rough = mesh(6, 1.06);

  const day = matchMedia('(prefers-color-scheme: light)'), sun = norm([-.52, .62, .70]), deep = 17;
  let zoom = 1, n2 = N, W, H, gw, gh, at, focus, dist, tall, raf = 0, last = 0;
  const s = { from: SHAPES.indexOf(shape), to: SHAPES.indexOf(shape), t: 1, mouth: 0, turn: 0, open: 0, press: 0, wantPress: 0, lift: 0, wantLift: 0, px: -999, py: -999, tx: 0, ty: 0, cx: 0, cy: 0, dx: 0, dy: 0, age: 0 };
  const FOV = .42;
  let less = 1; // drops when frames come late
  const size = () => {
    const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, small ? 1.75 : 1.5) * less; W = cv.width = Math.round(r.width * dpr); H = cv.height = Math.round(r.height * dpr);
    if (!r.width) return; tall = solo || r.width < 901; const asp = W / H;
    const viewH = solo ? (fill ? 172 / asp : Math.max(172 / asp, Math.min(172, 172 * wide / asp))) : tall ? Math.max(168 / asp, 313) : Math.max(152, 292 / asp); dist = viewH / 2 / Math.tan(FOV / 2);
    gw = Math.ceil(viewH * asp * (tall ? 1.35 : 1.22)) + 14; gh = Math.ceil(viewH * (tall ? 1.35 : 1.22)) + 22;
    at = solo ? [Math.round((gw - N) / 2), Math.round((gh - N) / 2)] : tall ? [Math.round((gw - N) / 2), Math.round(gh / 2 - viewH * .5 + 14)] : [Math.round(gw / 2 + viewH * asp * .5 - N - viewH * asp * .025), Math.round(gh / 2 - viewH * .5 + (viewH - N) / 2 + 7)];
    if (fit) { const f = fit(r); zoom = f.zoom; n2 = Math.ceil(N / zoom); const v = r.height / f.unit; dist = v / 2 / Math.tan(FOV / 2); gw = Math.ceil(v * asp * 1.24) + 14; gh = Math.ceil(v * 1.24) + 22; at = [0, 0]; const c = ray(f.x / r.width, f.y / r.height, 9); at = [Math.round(c[0] - f.at[0] / zoom), Math.round(c[1] - f.at[1] / zoom)]; }
    focus = [at[0] + n2 / 2 - gw / 2, gh / 2 - at[1] - n2 / 2];
    gl.bindTexture(gl.TEXTURE_2D, field); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gw, gh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    trail = new Float32Array(gw * gh); wet = 0; soak();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, field, 0); wake();
  };
  // what a finger or the pointer has drawn: it comes up at once, glows, cools down and sinks back
  let px8 = null; const soak = () => { if (px8?.length !== trail.length) px8 = new Uint8Array(trail.length); for (let i = 0; i < trail.length; i++) px8[i] = trail[i] * 255; gl.bindTexture(gl.TEXTURE_2D, ink); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gw, gh, 0, gl.RED, gl.UNSIGNED_BYTE, px8); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); };
  const dry = (dt) => { if (!wet) return; let m = 0; for (let i = 0; i < trail.length; i++) if (trail[i]) { trail[i] = Math.max(0, trail[i] - dt * (trail[i] > .55 ? .3 : .11)); if (trail[i] > m) m = trail[i]; } wet = m; soak(); };
  const dab = (x, y) => { const R = 3.4; for (let j = Math.max(0, Math.floor(y - R)); j <= Math.min(gh - 1, y + R); j++) for (let i = Math.max(0, Math.floor(x - R)); i <= Math.min(gw - 1, x + R); i++) { const v = Math.max(0, 1.25 - Math.hypot(i - x, j - y) / R); const k = j * gw + i; trail[k] = Math.max(trail[k], Math.min(1, v)); } };
  const camera = () => { const y = tall || fit ? 0 : s.lift * (focus[1] + 2), e = [-dist * .24 + s.cx * 14, y - dist * .16 + s.cy * 10, dist * .955]; return [e, viewProj(e, [0, y, 0], FOV, W / H), y]; };
  const ray = (x, y, z) => { // 0..1 across the canvas, to a pin at height z
    const [e, , ly] = camera(), d0 = norm(sub(e, [0, ly, 0])), X = norm(cross([0, 1, 0], d0)), Y = cross(d0, X), k = Math.tan(FOV / 2), a = (x * 2 - 1) * k * W / H, b = (1 - y * 2) * k;
    const d = d0.map((v, i) => -v + X[i] * a + Y[i] * b), u = (z - e[2]) / d[2]; return [e[0] + d[0] * u + gw / 2, gh / 2 - e[1] - d[1] * u];
  };
  const draw = () => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, gw, gh); gl.disable(gl.DEPTH_TEST); gl.useProgram(A.p); gl.bindVertexArray(empty); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ink); gl.uniform1i(A.u('ink'), 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, map);
    gl.uniform2f(A.u('grid'), gw, gh); gl.uniform2f(A.u('at'), ...at); gl.uniform1f(A.u('zoom'), zoom); gl.uniform2f(A.u('ptr'), s.px, s.py); gl.uniform3f(A.u('drop'), s.dx, s.dy, s.age); gl.uniform1f(A.u('from'), s.from); gl.uniform1f(A.u('to'), s.to); gl.uniform1f(A.u('t'), s.t); gl.uniform1f(A.u('press'), s.press); for (const k of ['mouth', 'turn', 'open']) gl.uniform1f(A.u(k), s[k]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.clearColor(...(day.matches ? [.875, .894, .886] : [.043, .239, .165]), 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(B.p); gl.bindTexture(gl.TEXTURE_2D, field); const [e, m] = camera();
    gl.uniformMatrix4fv(B.u('vp'), false, m); gl.uniform2f(B.u('grid'), gw, gh); gl.uniform2f(B.u('focus'), ...focus); gl.uniform3f(B.u('eye'), ...e); gl.uniform3f(B.u('sun'), ...sun); gl.uniform1f(B.u('deep'), deep); gl.uniform1f(B.u('day'), day.matches ? 1 : 0);
    const part = ([a, n], x, y, w, h, ...skip) => { gl.bindVertexArray(a); gl.uniform3i(B.u('org'), x, y, w); gl.uniform4i(B.u('skip'), ...skip); gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0, w * h); };
    const y1 = tall && !solo && !fit ? Math.round(gh * .68) : gh, x0 = tall ? 0 : Math.round(gw * .22), y0 = Math.max(0, at[1]); // the far left is hidden behind the text
    const yn = Math.min(gh, at[1] + n2); part(fine, at[0], y0, n2, yn - y0, 0, 0, 0, 0); part(rough, x0, 0, gw - x0, y1, at[0], y0, at[0] + n2, yn);
  };
  let cost = 16, n = 0, prev = 0, busy0 = false;
  const tick = (now) => {
    if (s.dead) return;
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    s.t = Math.min(1, s.t + dt / 1.5); if (busy0 && dt > .001) { cost = cost * .85 + (now - prev) * .15; if (++n > 14 && cost > 26 || n > 5 && cost > 110 || n > 1 && now - prev > 700) { if (less > .6 && cost < 110) { less -= .25; n = 0; cost = 16; size(); } else if (cost > 40) { s.dead = 1; onslow?.(); return; } } } prev = now; s.press += (s.wantPress - s.press) * Math.min(1, dt * 7); if (s.age) { s.age += dt; if (s.age > 3) s.age = 0; } s.cx += (s.tx - s.cx) * Math.min(1, dt * 4); s.cy += (s.ty - s.cy) * Math.min(1, dt * 4); s.lift = still ? s.wantLift : s.lift + (s.wantLift - s.lift) * Math.min(1, dt * 3.5);
    dry(dt); const moving = flow(still ? 1 : 1 - Math.exp(-dt * 9)); draw();
    const busy = moving || wet > 0 || s.t < 1 || s.age > 0 || Math.abs(s.lift - s.wantLift) > .002 || Math.abs(s.press - s.wantPress) > .004 || Math.abs(s.tx - s.cx) + Math.abs(s.ty - s.cy) > .004;
    busy0 = busy; raf = busy ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => { if (!raf) { busy0 = false; last = performance.now(); raf = requestAnimationFrame(tick); } };
  new ResizeObserver(size).observe(cv); day.addEventListener('change', wake); size();
  return {
    set(o) { Object.assign(s, o); wake(); },
    show(name) { const i = SHAPES.indexOf(name); if (i === s.to) return; s.from = s.t > .5 ? s.to : s.from; s.to = i; s.t = still ? 1 : 0; wake(); },
    lift(v) { s.wantLift = v; wake(); }, // 0 keeps the shape high, as in the opening; 1 centres it
    live(i, h) { const l = live[i]; l.want.set(h); if (!l.set) { l.set = true; l.now.set(h); } l.busy = true; wake(); },
    move(box, alone) { if (cv.parentNode === box && solo === alone) return; box.append(cv); solo = alone; size(); },
    ray,
    cell(x, y) { const p = this.ray(x, y, 9); return [p[0] - at[0], p[1] - at[1]]; },
    point(x, y) { s.tx = x - .5; s.ty = .5 - y; [s.px, s.py] = this.ray(x, y, 0); s.wantPress = 1; wake(); },
    drop(x, y) { if (still) return; [s.dx, s.dy] = this.ray(x, y, 0); s.age = .01; wake(); }, // a ring runs out from a click or tap
    pen(x, y) { const p = this.ray(x, y, 3), q = pen || p, n = Math.max(1, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 1.2)); for (let i = 1; i <= n; i++) dab(q[0] + (p[0] - q[0]) * i / n, q[1] + (p[1] - q[1]) * i / n); pen = p; wet = 1; soak(); wake(); }, // draw on the pins
    up() { pen = null; },
    leave() { s.wantPress = 0; s.tx = s.ty = 0; wake(); },
    async drawn() { draw(); const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); while (!gl.isContextLost() && gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED) await new Promise((r) => setTimeout(r, 30)); }, // the first picture is really there
  };
}

// The same shapes as flat dots, for browsers without WebGL2 or devices too slow for the wall.
export async function flat(cv, src) {
  const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = N * SHAPES.length; c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const live = [0, 1].map(() => new Float32Array(N * N)); let name = 'logo', box = [0, 0, 1]; const day = matchMedia('(prefers-color-scheme: light)');
  const paint = () => {
    const r = cv.getBoundingClientRect(); if (!r.width) return; const d = Math.min(devicePixelRatio, 2), i = SHAPES.indexOf(name), p = i < LIVE ? g.getImageData(i * N, 0, N, N).data : null, h = (j) => (p ? p[j * 4] / 255 : live[i - LIVE][j]);
    cv.width = r.width * d; cv.height = r.height * d; const o = cv.getContext('2d'), wide = r.width > r.height * 1.2, m = Math.min(r.width * (wide ? .46 : .94), r.height * (wide ? .78 : .94)); box = [wide ? r.width * .97 - m : (r.width - m) / 2, (r.height - m) / 2 + (wide ? 20 : 0), m]; o.scale(d, d);
    for (let j = 0; j < N * N; j++) { const v = h(j); if (v < .06) continue; const x = j % N, y = j / N | 0, k = Math.max(0, Math.min(1, .72 + (v - h(Math.max(0, j - N - 1))) * 1.6)) * (p ? (day.matches && i === 4 ? 1.1 - p[j * 4 + 1] / 255 * .75 : p[j * 4 + 1] / 255) : 1) * (.45 + v * .55), q = day.matches ? [190 - 180 * k, 205 - 115 * k, 197 - 135 * k] : [30 + 205 * k, 48 + 192 * k, 40 + 198 * k]; o.fillStyle = `rgb(${q})`; o.fillRect(box[0] + x * m / N, box[1] + y * m / N, m / N * .82, m / N * .82); }
  };
  new ResizeObserver(paint).observe(cv); day.addEventListener('change', paint);
  return { pen() {}, up() {}, show(n) { name = n; paint(); }, live(i, v) { live[i].set(v); if (name === `live${i}`) paint(); }, set(o) { if (o.open !== undefined) { const n = o.open > .5 ? 'file' : 'recivity'; if (name !== n && (name === 'file' || name === 'recivity')) { name = n; paint(); } } }, move(b) { if (cv.parentNode !== b) { b.append(cv); paint(); } }, cell(x, y) { const r = cv.getBoundingClientRect(); return [(x * r.width - box[0]) / box[2] * N, (y * r.height - box[1]) / box[2] * N]; }, lift() {}, drop() {}, point() {}, leave() {} };
}

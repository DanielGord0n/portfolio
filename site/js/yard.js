// A line of searches in front of eight servers. Each ball is one search; a server takes one at a time.
// Plain WebGL2, no library. A model of the problem I worked on, not the real system.
export const SERVERS = 8, FULL = 220;
const GAP = 1.22, X0 = -GAP * 3.5, STEP = .36, R = .135, ROW = .66, LONG = 8.64, Z0 = 2.05, TAKES = .5;
const line = (s) => { const n = Math.floor(s / LONG), k = s - n * LONG, turn = Math.min(1, Math.max(0, (k - (LONG - .5)) / .5)), e = turn * turn * (3 - 2 * turn), x = n % 2 ? LONG - k : k; return [x - LONG / 2, Z0 + (n + e) * ROW]; }; // it winds back and forth like a rope line
const HEAD = '#version 300 es\nprecision highp float; uniform mat4 vp; uniform vec3 eye; uniform float day, flip, time; uniform float on[8]; uniform float hot[8];\n';
const LOOK = `vec3 haze(vec3 c, vec3 p, vec3 bg){ float d = smoothstep(9.5, 19., length(p-vec3(1.,0.,3.))+max(0.,-p.x-2.)*.9); return mix(c, bg, d); }
vec3 BG(){ return mix(vec3(.0018,.003,.0024), vec3(.738,.768,.753), day); }
vec3 show(vec3 c){ c = mix(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14), c, day); return pow(clamp(c,0.,1.), vec3(1./2.2)); }
vec3 pools(vec3 p, vec3 n){ vec3 s = vec3(0); for(int i=0;i<8;i++){ vec3 d = vec3(${X0.toFixed(3)}+float(i)*${GAP}, 1.15, .62) - p; float q = dot(d,d); s += on[i]*vec3(.16,.95,.52)*(.75+hot[i]*.5)*max(.15,dot(n,normalize(d)))/(1.+q*1.1); } return s; }\n`;
const BOX_V = HEAD + `layout(location=0) in vec3 v; layout(location=1) in vec3 n; out vec3 P, N, L; flat out int I;
void main(){ I = gl_InstanceID; L = v; P = v*vec3(.52,1.16,.56) + vec3(${X0.toFixed(3)}+float(I)*${GAP}, 1.18, 0.); N = n; vec3 q = P; q.y *= flip; gl_Position = vp*vec4(q,1.); }`;
const BOX_F = HEAD + LOOK + `in vec3 P, N, L; flat in int I; out vec4 o;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
float slab(vec2 p, vec2 c, vec2 h, float e){ vec2 d = abs(p-c)-h; return smoothstep(e,-e,max(d.x,d.y)); }
void main(){
  float lit = on[I]; vec3 V = normalize(eye-P); vec3 paint = mix(vec3(.030,.036,.033), vec3(.60,.635,.62), day), c;
  float sky = .5+.5*N.y; vec3 amb = mix(vec3(.5,.62,.57)*(.35+.65*sky), vec3(.55+.5*sky), day);
  if (N.z > .5) {
    vec2 q = L.xy*vec2(.52,1.16), e = fwidth(q)*.75; float w = max(e.x,e.y);
    c = paint*amb*1.2; float door = slab(q, vec2(0.), vec2(.445,1.07), w);
    float r = (q.y+1.04)/.13, k = floor(r), f = fract(r); // sixteen machines behind the glass
    float unit = slab(vec2(q.x,(f-.5)*.13), vec2(0.), vec2(.40,.052), w), bay = 0.; float b = (q.x+.385)/.074, bi = floor(b);
    if (q.x < .2) bay = slab(vec2((fract(b)-.5)*.074,(f-.5)*.13), vec2(0.), vec2(.030,.034), w);
    float id = hash(vec2(k, float(I))), blink = step(.35, hash(vec2(k*7.+float(I)*31., floor(time*(5.+9.*id))))), start = smoothstep(0.,.06, lit*1.1 - k/16.); // the machines come on from the bottom up
    vec3 steel = mix(vec3(.05,.058,.054), vec3(.40,.43,.415), day)*(.8+.5*id), glow = vec3(.10,.62,.34)*start*mix(1.,.5,day);
    vec3 in_ = mix(vec3(.004), vec3(.05,.06,.055), day) + glow*.05; in_ = mix(in_, steel*amb + glow*(.42+.22*(1.-abs(q.x)*2.)), unit); in_ = mix(in_, steel*.28*amb + glow*(.16+.5*hash(vec2(bi,k+float(I)*3.))*step(.3,hash(vec2(bi+k*3.,floor(time*2.+id*9.))))), bay);
    float led = slab(vec2(q.x,(f-.5)*.13), vec2(.275,0.), vec2(.013,.013), w) + slab(vec2(q.x,(f-.5)*.13), vec2(.325,0.), vec2(.013,.013), w)*blink;
    in_ += led*mix(vec3(.05,.012,.004)*(1.-day), vec3(.25,2.6,1.25), start);
    vec3 r3 = reflect(-V, vec3(0,0,1)); float f0 = .04+.7*pow(1.-max(V.z,0.),5.), band = smoothstep(.06,0.,abs(r3.x*.8-r3.y+.35)-.10); in_ += f0*(mix(vec3(.10,.14,.12), vec3(.9), day)+band*mix(.55,.3,day)); // the glass
    c = mix(c, in_, door); c += slab(q, vec2(.47,0.), vec2(.010,.13), w)*mix(vec3(.12),vec3(.2),day);
  } else { float seam = N.x != 0. ? smoothstep(.012,.0,abs(abs(L.z)-.86)*.56) : 0.; c = paint*amb*(N.y>.5?1.25:.72)*(1.-.5*seam); c += paint*vec3(.2,1.,.6)*(I>0?on[I-1]:0.)*.4*max(0.,-N.x)*smoothstep(-1.,1.,L.z); }
  c += paint*.8*smoothstep(-.6,-1.,L.y)*0.; c = mix(c, c*.32, step(flip,0.)*(1.-day)*.3); o = vec4(show(haze(c, P, BG())),1.);
}`;
const BALL_V = HEAD + `layout(location=0) in vec3 v; layout(location=2) in vec4 at; out vec3 P, N; out float A;
void main(){ N = v; P = at.xyz + v*${R}*at.w; A = at.w; vec3 q = P; q.y *= flip; gl_Position = vp*vec4(q,1.); }`;
const BALL_F = HEAD + LOOK + `in vec3 P, N; in float A; out vec4 o;
void main(){ vec3 n = normalize(N), V = normalize(eye-P); float f = pow(1.-max(dot(n,V),0.),3.), up = .5+.5*n.y; vec3 h = normalize(V+normalize(vec3(-.4,.9,.5)));
  vec3 night = vec3(1.,.27,.018)*(.22+.62*max(dot(n,V),0.)*(.45+.55*up)) + vec3(1.,.42,.08)*f*.25 + pools(P,n)*.4 + pow(max(dot(n,h),0.),60.)*.9;
  vec3 noon = vec3(.93,.44,.055)*(.42+.62*up) + pow(max(dot(n,h),0.),50.)*.7 + vec3(1.,.9,.75)*f*.12;
  o = vec4(show(haze(mix(night,noon,day), P, BG())),1.); }`;
const GLOW_V = HEAD + `layout(location=0) in vec3 v; layout(location=2) in vec4 at; out vec2 U; out vec3 P; out float A;
void main(){ U = v.xz; float s = mix(.62,.30,day); P = vec3(at.x+v.x*s*at.w+day*.05, .004, at.z+v.z*s*at.w*.95-day*.03); A = at.w*exp(-(at.y-${R})*1.6); gl_Position = vp*vec4(P,1.); }`;
const GLOW_F = HEAD + LOOK + `in vec2 U; in vec3 P; in float A; out vec4 o;
void main(){ float r = length(U), k = max(0.,1.-r); k *= k; float far = 1.-smoothstep(9.5,19.,length(P-vec3(1.,0.,3.))); o = day > .5 ? vec4(.10,.13,.11, k*A*.62*far) : vec4(vec3(1.,.36,.05)*k*A*.17*far, 0.); }`;
const FLOOR_V = HEAD + `layout(location=0) in vec3 v; out vec3 P; void main(){ P = vec3(v.x*34., 0., v.z*26.+4.); gl_Position = vp*vec4(P,1.); }`;
const FLOOR_F = HEAD + LOOK + `in vec3 P; out vec4 o;
void main(){ vec2 g = P.xz/.61, w = fwidth(g); vec2 l = abs(fract(g)-.5); float seam = max(smoothstep(.5-.02-w.x, .5-.004, l.x)*(1.-smoothstep(.2,.7,w.x)), smoothstep(.5-.02-w.y, .5-.004, l.y)*(1.-smoothstep(.2,.7,w.y)));
  vec3 V = normalize(eye-P); float f = pow(1.-max(V.y,0.),4.); vec3 c = mix(vec3(.0125,.0155,.014), vec3(.655,.69,.675), day);
  float under = smoothstep(.95,.35,abs(P.z))*step(abs(P.x),${(GAP * 4).toFixed(2)}); c *= 1.-under*.45; c += pools(P, vec3(0,1,0))*mix(.085,.09,day); c *= 1.-seam*mix(.55,.16,day);
  o = vec4(show(haze(c, P, BG())), mix(mix(.86,.52,f), mix(.93,.72,f), day)); }`;

export async function yard(cv, { still = false, close = false, fill = 46, onslow, onchange } = {}) {
  const gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('no webgl2');
  const made = [], prog = (a, b) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); } gl.linkProgram(p); made.push(p); const u = {}; return { p, u: (n) => (n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n))) }; };
  const BOX = prog(BOX_V, BOX_F), BALL = prog(BALL_V, BALL_F), GLOW = prog(GLOW_V, GLOW_F), FLOOR = prog(FLOOR_V, FLOOR_F); const later = gl.getExtension('KHR_parallel_shader_compile'); for (const p of made) { while (later && !gl.isContextLost() && !gl.getProgramParameter(p, later.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 20)); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) || gl.getAttachedShaders(p).map((h) => gl.getShaderInfoLog(h)).join(' ')); } // the page stays free while the graphics card gets ready
  const MAX = 330, at = new Float32Array(MAX * 4), atb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, atb); gl.bufferData(gl.ARRAY_BUFFER, at.byteLength, gl.DYNAMIC_DRAW);
  const mesh = (v, ix, n, each) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); const put = (d, loc) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0); }; put(v, 0); if (n) put(n, 1); if (each) { gl.bindBuffer(gl.ARRAY_BUFFER, atb); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(2, 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); return [a, ix.length]; };
  const bv = [], bn = [], bi = []; for (const ax of [0, 1, 2]) for (const s of [1, -1]) { const k = bv.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0]; p[ax] = s; p[(ax + 1) % 3] = a * s; p[(ax + 2) % 3] = b; bv.push(...p); const n = [0, 0, 0]; n[ax] = s; bn.push(...n); } bi.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const sv = [], si = [], SX = 14, SY = 9; for (let j = 0; j <= SY; j++) for (let i = 0; i <= SX; i++) { const a = i / SX * 6.28319, b = j / SY * 3.14159; sv.push(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)); } for (let j = 0; j < SY; j++) for (let i = 0; i < SX; i++) { const k = j * (SX + 1) + i; si.push(k, k + 1, k + SX + 1, k + 1, k + SX + 2, k + SX + 1); }
  const quad = [-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], qi = [0, 2, 1, 0, 3, 2], box = mesh(bv, bi, bn), ball = mesh(sv, si, null, true), disc = mesh(quad, qi, null, true), floor = mesh(quad, qi), light = matchMedia('(prefers-color-scheme: light)');

  /* The line and the servers */
  const rack = Array.from({ length: SERVERS }, (_, i) => ({ up: i === 0, on: +(i === 0), hot: 0, free: 0, hand: false })); let balls = [], going = [], auto = false, owed = 0, flood = 0, clock = 0, next = 0, idle = 0;
  const arrive = (n) => { for (let i = 0; i < n && balls.length < FULL; i++) balls.push({ s: Math.max((balls.length + (still ? 0 : 26)) * STEP, (balls.at(-1)?.s ?? 0) + STEP), v: 0 }); };
  const step = (dt) => {
    clock += dt; owed += dt * (1.5 + (flood > 0 ? 70 : 0)); flood -= dt; while (owed > 1) { owed--; arrive(1); }
    next -= dt; const up = rack.filter((r) => r.up).length; if (auto && balls.length > 26 && next <= 0 && up < SERVERS) { rack.find((r) => !r.up).up = true; next = .55; idle = 0; } if (balls.length > 5) idle = 0; else if ((idle += dt) > 1.6 && up > 1) { const r = rack.findLast((q) => q.up); r.up = r.hand = false; idle = .6; }
    rack.forEach((r, i) => { r.on += Math.sign(+r.up - r.on) * Math.min(Math.abs(+r.up - r.on), dt / .9); r.hot *= Math.exp(-dt * 4); r.free -= dt; if (r.up && r.on > .98 && r.free <= 0 && balls.length && balls[0].s < 1.2) { const b = balls.shift(), [x, z] = line(Math.max(0, b.s)); going.push({ x, z, i, t: 0, h: .75 + (clock * 7.3 % 1) * .9 }); r.free = TAKES; } });
    balls.forEach((b, k) => { const want = k * STEP, gap = b.s - want, v = Math.min(24, gap * 3.2); b.v += (v - b.v) * Math.min(1, dt * 9); b.s = Math.max(want, b.s - b.v * dt); });
    going = going.filter((g) => { g.t += dt / (.42 + Math.abs(g.x - (X0 + g.i * GAP)) * .045); if (g.t >= 1) { rack[g.i].hot = 1; return false; } return true; });
  };
  const place = () => { let n = 0; const put = (x, y, z, w) => { if (n < MAX) at.set([x, y, z, w], n++ * 4); }; for (const g of going) { const e = g.t * g.t * (3 - 2 * g.t), x1 = X0 + g.i * GAP; put(g.x + (x1 - g.x) * e, R + (g.h - R) * e + Math.sin(e * 3.14159) * .55, g.z + (.5 - g.z) * e, 1 - Math.max(0, g.t - .85) * 4); } for (const b of balls) { const [x, z] = line(b.s); put(x, R, z, 1); } gl.bindBuffer(gl.ARRAY_BUFFER, atb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, at.subarray(0, n * 4)); return n; };

  /* The camera stands to one side, with the picture shifted over so the words have room */
  let W = 1, H = 1, less = 1, cx = 0, cy = 0, tx = 0, ty = 0, vp = null, eye = null; const small = matchMedia('(max-width:900px)').matches;
  const cam = () => {
    const asp = W / H, tall = close || cv.clientWidth < 901, wide = tall ? 1 : 0; eye = tall ? [-3.6 + cx * .8, 4.6 + cy * .5, 12.2] : [-5.6 + cx * 1.3, 4.1 + cy * .8, 11.6]; const look = tall ? [.25, .35, 2.6] : [.35, .55, 2.2], fov = tall ? 2 * Math.atan(.40 * Math.max(.92, 1.42 / asp)) : 2 * Math.atan(Math.max(.44, .83 / asp)), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const z = norm(sub(eye, look)), x = norm(cross([0, 1, 0], z)), y = cross(z, x), f = 1 / Math.tan(fov / 2), a = .5, b = 60, V = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1], P = [f / asp, 0, 0, 0, 0, f, 0, 0, wide ? 0 : -.37, wide ? 0 : .02, (b + a) / (a - b), -1, 0, 0, 2 * a * b / (a - b), 0], o = [];
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += P[k * 4 + r] * V[c * 4 + k]; o.push(s); } vp = o;
  };
  const size = () => { const d = Math.min(devicePixelRatio, small ? 1.75 : 1.5) * less; W = cv.width = Math.max(1, Math.round(cv.clientWidth * d)); H = cv.height = Math.max(1, Math.round(cv.clientHeight * d)); draw(); };
  const draw = () => {
    cam(); const n = place(), day = +light.matches, use = (q, flip = 1) => { gl.useProgram(q.p); gl.uniformMatrix4fv(q.u('vp'), false, vp); gl.uniform3f(q.u('eye'), ...eye); gl.uniform1f(q.u('day'), day); gl.uniform1f(q.u('flip'), flip); gl.uniform1f(q.u('time'), clock); gl.uniform1fv(q.u('on'), rack.map((r) => r.on)); gl.uniform1fv(q.u('hot'), rack.map((r) => r.hot)); }, inst = ([a, c], k) => { gl.bindVertexArray(a); gl.drawElementsInstanced(gl.TRIANGLES, c, gl.UNSIGNED_SHORT, 0, k); };
    gl.viewport(0, 0, W, H); gl.clearColor(...(day ? [.875, .89, .882] : [.0235, .039, .0314]), 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true);
    gl.frontFace(gl.CW); use(BOX, -1); inst(box, SERVERS); gl.frontFace(gl.CCW); use(BALL, -1); inst(ball, n); // what the floor mirrors
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); use(FLOOR); inst(floor, 1);
    gl.depthMask(false); if (!day) gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); use(GLOW); inst(disc, n); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); use(BOX); inst(box, SERVERS); gl.frontFace(gl.CW); use(BALL); inst(ball, n); gl.frontFace(gl.CCW);
  };
  let raf = 0, last = 0, cost = 16, seen = 0, live = false, told = '';
  const tell = () => { const s = { waiting: balls.length, running: rack.filter((r) => r.up).length, full: balls.length >= FULL }, k = `${s.waiting} ${s.running}`; if (k !== told) { told = k; onchange?.(s); } };
  const tick = (now) => { if (!live) return; raf = requestAnimationFrame(tick); const gone = now - last; last = now; if (gone < 250) { cost = cost * .92 + gone * .08; if (++seen > 40 && cost > 27) { if (less > .55) { less -= .22; seen = 0; cost = 16; size(); } else if (cost > 60) { live = false; onslow?.(); return; } } } const dt = Math.min(.05, gone / 1000); cx += (tx - cx) * Math.min(1, dt * 3); cy += (ty - cy) * Math.min(1, dt * 3); step(dt); draw(); tell(); };
  arrive(fill); balls.forEach((b, i) => { b.s = i * STEP; }); new ResizeObserver(size).observe(cv); light.addEventListener('change', draw); size(); tell();
  const jump = (s) => { for (let i = 0; i < s * 40; i++) step(.025); draw(); tell(); }; // without motion, show how it ends up
  return {
    rush() { flood = 1.6; if (still) jump(3); }, scale(v) { auto = v; next = 0; if (still) jump(v ? 9 : .1); }, run(v) { if (v === live || still) return; live = v; cancelAnimationFrame(raf); if (v) { last = performance.now(); seen = 0; raf = requestAnimationFrame(tick); } }, point(x, y) { tx = (x - .5) * 2; ty = (.5 - y) * 2; }, jump,
    hit(x, y) { let best = -1, near = 1e9; rack.forEach((_, i) => { const p = [X0 + i * GAP, 1.18, .56, 1], q = [0, 1, 3].map((r) => p.reduce((s, v, c) => s + v * vp[c * 4 + r], 0)), X = (q[0] / q[2] + 1) / 2, Y = (1 - q[1] / q[2]) / 2, e = vp[5] * .62 * 1.16 / q[2], d = Math.abs(X - x) * W / H; if (Math.abs(Y - y) < e && d < e * .62 && d < near) { near = d; best = i; } }); return best; },
    start(i) { if (i > 0) { rack[i].up = !rack[i].up; idle = -4; if (still) jump(3); } return rack[i]?.up; }, up: (i) => rack[i].up,
    async drawn() { draw(); const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); while (!gl.isContextLost() && gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED) await new Promise((r) => setTimeout(r, 30)); }
  };
}

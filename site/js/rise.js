// A floor of metal pins seen from the side. Each person stands somewhere on it, and the pins around them rise with how well they fit the question.
// Plain WebGL2. Where that can't run, the same floor is drawn once per change on a 2D canvas.
import { webgl2 } from './gl.js?v=38';
const VERT = `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec3 v; layout(location=1) in vec3 n; uniform sampler2D field; uniform mat4 vp; uniform vec2 grid;
out vec3 P, Nn; out float H, Z, Hot; flat out vec2 C;
void main(){ vec2 c = vec2(gl_InstanceID % int(grid.x), gl_InstanceID / int(grid.x)); vec4 f = texelFetch(field, ivec2(c), 0); H = f.r; Hot = f.g; C = c; Z = v.z; P = vec3(c.x-grid.x*.5+.5+v.x, grid.y*.5-c.y-.5+v.y, H+v.z); Nn = n; gl_Position = vp*vec4(P,1.); }`;
const FRAG = `#version 300 es
precision highp float; precision highp sampler2D;
in vec3 P, Nn; in float H, Z, Hot; flat in vec2 C; out vec4 o; uniform sampler2D field; uniform vec2 grid; uniform vec3 eye, sun, bg; uniform float day;
float ht(vec2 p){ return texture(field, vec2(p.x+grid.x*.5, grid.y*.5-p.y)/grid).r; }
float soft(vec3 d, vec3 c, float a, float b){ return smoothstep(a,b,dot(d,normalize(c))); }
vec3 env(vec3 d){ vec3 c = mix(vec3(.045,.10,.075),vec3(.42,.47,.45),day)*(1.+.8*d.z);
  c += soft(d,vec3(-.55,.35,.75),.80,.93)*mix(vec3(2.9,3.1,3.),vec3(1.9),day); c += soft(d,vec3(.9,.35,.25),.86,.97)*mix(vec3(.9,1.7,1.3),vec3(1.1),day); return c+soft(d,vec3(.1,-.9,.45),.90,.98)*mix(vec3(.35,.5,.42),vec3(.8),day); }
void main(){
  vec3 v = normalize(eye-P), n = normalize(Nn); vec2 c = vec2(C.x-grid.x*.5+.5, grid.y*.5-C.y-.5);
  vec2 g = vec2(ht(c+vec2(1.5,0))-ht(c-vec2(1.5,0)), ht(c+vec2(0,1.5))-ht(c-vec2(0,1.5)))/3.; vec3 big = normalize(vec3(-g*.8,1.));
  vec3 m = normalize(n*vec3(.85,.85,1.)+(big-vec3(0,0,1))*.8), r = reflect(-v,m);
  float sh = 1.; for(int i=1;i<=16;i++){ float s=float(i)*1.05; vec3 w=P+n*.1+sun*s; sh=min(sh,1.-smoothstep(-.2,1.2,ht(w.xy)-w.z)); }
  float ao=0.; for(int i=0;i<8;i++){ float a=float(i)*.785; ao+=clamp((ht(P.xy+vec2(cos(a),sin(a))*1.4)-P.z)/2.2+.1,0.,1.); } ao=1.-ao/8.; ao*=ao;
  float up = smoothstep(.8,2.6,H), down = smoothstep(-.1,-5.,Z);
  vec3 low = mix(vec3(.012,.16,.095),vec3(.60,.72,.655),day), high = mix(vec3(.90,.93,.915),vec3(.02,.20,.125),day), metal = mix(low,high,up);
  float f = pow(1.-max(dot(m,v),0.),5.), d = max(dot(m,sun),0.)*sh;
  vec3 col = env(r)*(metal+(1.-metal)*f*.5)*mix(.35,1.,sh)*ao*.8 + metal*d*.75 + metal*ao*.3;
  col *= mix(1.,.38,down*(1.-up*.45)); col = mix(col, vec3(1.,.50,.10)*(.30+.9*d+.55*env(r).g*.4)*ao*mix(1.,.55,down), Hot);
  col = col*(2.51*col+.03)/(col*(2.43*col+.59)+.14); col = pow(clamp(col,0.,1.),vec3(1./2.2));
  vec2 q = abs(c)/(grid*.5); float edge = smoothstep(.80,1.,max(q.x,q.y)); o = vec4(mix(col,bg,edge),1.);
}`;
const SEG = 8, pin = () => { const R = .43, prof = [[R, -26, 1, 0], [R, -.14, 1, 0], [R * .9, -.02, .7, .71], [R * .55, .08, .3, .95], [0, .11, 0, 1]], v = [], ix = []; for (const [r, z, a, b] of prof) for (let i = 0; i < SEG; i++) { const t = i / SEG * 6.28319; v.push(Math.cos(t) * r, Math.sin(t) * r, z, Math.cos(t) * a, Math.sin(t) * a, b); } for (let j = 0; j < 4; j++) for (let i = 0; i < SEG; i++) { const a = j * SEG + i, b = j * SEG + (i + 1) % SEG; ix.push(a, b, a + SEG); if (j < 3) ix.push(b, b + SEG, a + SEG); } return [new Float32Array(v), new Uint16Array(ix)]; };
const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const FOV = .36;

/* spots: where each person stands, in pins from the middle. size(w, h) says how big the floor is and where to look from. */
export async function rise(cv, { spots, floor, view, still, onmove, onslow }) {
  const [gw, gh] = floor, N = gw * gh, now = new Float32Array(N), want = new Float32Array(N), hot = new Float32Array(N), hotTo = new Float32Array(N), px = new Float32Array(N * 4), day = matchMedia('(prefers-color-scheme: light)');
  const base = Float32Array.from({ length: N }, (_, i) => { const x = i % gw, y = i / gw | 0; return .35 + .35 * Math.sin(x * .13 + y * .07) * Math.sin(y * .17 - x * .05); }); for (const [x, y] of spots) base[Math.floor(gh / 2 - y) * gw + Math.floor(x + gw / 2)] = 2.6; now.set(base); want.set(base);
  let gl = null; try { gl = webgl2(cv, { antialias: true, alpha: false }); } catch { /* the flat floor below */ }
  let W = 1, H = 1, eye, mat, raf = 0, last = 0, less = 1, cost = 16, seen = 0, dead = false, lean = 0, leanTo = 0; const sun = norm([-.55, .30, .72]);
  const camera = () => { const r = cv.getBoundingClientRect(), { dist, tilt, look } = view(r.width, r.height); eye = [look[0] + Math.sin(lean) * dist * Math.cos(tilt), look[1] - Math.cos(lean) * dist * Math.cos(tilt), look[2] + dist * Math.sin(tilt)];
    const z = norm(sub(eye, look)), x = norm(cross([0, 0, 1], z)), y = cross(z, x), f = 1 / Math.tan(FOV / 2), n = 10, q = 900, A = (q + n) / (n - q), B = 2 * q * n / (n - q), V = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1], P = [f * H / W, 0, 0, 0, 0, f, 0, 0, 0, 0, A, -1, 0, 0, B, 0]; mat = []; for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) { let s = 0; for (let k = 0; k < 4; k++) s += P[k * 4 + i] * V[c * 4 + k]; mat.push(s); } };
  const spot = (x, y, z) => { const w = mat[3] * x + mat[7] * y + mat[11] * z + mat[15]; return [((mat[0] * x + mat[4] * y + mat[8] * z + mat[12]) / w + 1) / 2, (1 - (mat[1] * x + mat[5] * y + mat[9] * z + mat[13]) / w) / 2]; };
  let paint;
  if (gl) {
    const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); } gl.linkProgram(p); const later = gl.getExtension('KHR_parallel_shader_compile'); while (later && !gl.isContextLost() && !gl.getProgramParameter(p, later.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 20)); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getAttachedShaders(p).map((h) => gl.getShaderInfoLog(h)).join(' '));
    const u = (n) => gl.getUniformLocation(p, n), U = Object.fromEntries(['vp', 'grid', 'eye', 'sun', 'bg', 'day', 'field'].map((n) => [n, u(n)])), [vs, ix] = pin(); gl.bindVertexArray(gl.createVertexArray()); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, vs, gl.STATIC_DRAW); for (const k of [0, 1]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 24, k * 12); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.useProgram(p); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.uniform1i(U.field, 0);
    paint = () => { const bg = getComputedStyle(cv.parentNode).backgroundColor.match(/[\d.]+/g).slice(0, 3).map((v) => v / 255); for (let i = 0; i < N; i++) { px[i * 4] = now[i]; px[i * 4 + 1] = hot[i]; } gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, gw, gh, 0, gl.RGBA, gl.FLOAT, px); gl.viewport(0, 0, W, H); gl.clearColor(...bg, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(U.vp, false, mat); gl.uniform2f(U.grid, gw, gh); gl.uniform3f(U.eye, ...eye); gl.uniform3f(U.sun, ...sun); gl.uniform3f(U.bg, ...bg); gl.uniform1f(U.day, day.matches ? 1 : 0); gl.drawElementsInstanced(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0, N); };
  } else {
    let c2 = cv.getContext('2d'); if (!c2) { const n = cv.cloneNode(); cv.replaceWith(n); cv = n; c2 = cv.getContext('2d'); }
    const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k); still = true; let turn = 0; const back = document.createElement('canvas'), pen = back.getContext('2d');
    // a few milliseconds at a time on a canvas nobody sees, then shown whole
    paint = async () => { const mine = ++turn; back.width = W; back.height = H; let began = performance.now(); const L = day.matches, bg = getComputedStyle(cv.parentNode).backgroundColor.match(/[\d.]+/g).slice(0, 3).map(Number), low = L ? [150, 180, 164] : [20, 104, 70], high = L ? [12, 74, 50] : [232, 240, 236]; pen.fillStyle = `rgb(${bg})`; pen.fillRect(0, 0, W, H);
      for (let i = 0; i < N; i++) { if (i % gw === 0 && performance.now() - began > 6) { await new Promise((r) => setTimeout(r)); if (mine !== turn) return; began = performance.now(); } const gx = i % gw, gy = i / gw | 0, x = gx - gw / 2 + .5, y = gh / 2 - gy - .5, h = now[i], a = spot(x - .43, y, h), b = spot(x + .43, y, h), f = spot(x, y, 0), e = Math.min(1, Math.max(0, (Math.max(Math.abs(x) / gw, Math.abs(y) / gh) * 2 - .8) * 5)), up = Math.min(1, Math.max(0, (h - .8) / 1.8)), tilt = Math.max(-.35, Math.min(.35, ((now[i - 1] ?? h) - (now[i + 1] ?? h)) * -.12)), top = mix(mix(low, high, up), [255, 184, 77], hot[i]), w = (b[0] - a[0]) * W, X = a[0] * W, Y = a[1] * H; if (X + w < 0 || X > W) continue;
        pen.fillStyle = `rgb(${mix(top.map((v) => v * (.56 + tilt)), bg, e)})`; pen.fillRect(X, Y, w, f[1] * H - Y + w); pen.fillStyle = `rgb(${mix(top.map((v) => v * (.9 + tilt)), bg, e)})`; pen.beginPath(); pen.ellipse(X + w / 2, Y, w / 2, w * .3, 0, 0, 7); pen.fill(); } cv.width = W; cv.height = H; c2.drawImage(back, 0, 0); };
  }
  const size = (force) => { const r = cv.getBoundingClientRect(); if (!r.width) return; const d = Math.min(devicePixelRatio, r.width < 900 ? 1.75 : 1.5) * less; const w = Math.round(r.width * d), h = Math.round(r.height * d); if (w === W && h === H && !force) return; W = w; H = h; if (gl) { cv.width = W; cv.height = H; } camera(); paint(); onmove?.(); };
  const tick = (t) => { if (dead) return; const dt = Math.min(.05, (t - last) / 1000 || .016), gap = t - last; last = t; if (seen++ > 2) { cost = cost * .85 + gap * .15; if (seen > 16 && cost > 28) { if (less > .6) { less -= .25; seen = 0; cost = 16; size(); } else if (cost > 60) { dead = true; onslow?.(); return; } } }
    const k = still ? 1 : 1 - Math.exp(-dt * 5.5); let far = 0; for (let i = 0; i < N; i++) { const a = want[i] - now[i], b = hotTo[i] - hot[i]; now[i] += a * k; hot[i] += b * k; const m = Math.max(Math.abs(a), Math.abs(b) * 4); if (m > far) far = m; } lean += (leanTo - lean) * (still ? 1 : Math.min(1, dt * 4)); camera(); paint(); onmove?.(); raf = far > .02 || Math.abs(leanTo - lean) > .0008 ? requestAnimationFrame(tick) : 0; };
  const wake = () => { if (!raf && !dead) { last = performance.now(); seen = 0; raf = requestAnimationFrame(tick); } };
  const lift = (tall, best) => { want.set(base); hotTo.fill(0); spots.forEach(([sx, sy], p) => { const h = tall[p], R = 7; if (h < .05) return; const cx = Math.floor(sx + gw / 2), cy = Math.floor(gh / 2 - sy); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const x = cx + i, y = cy + j; if (x < 0 || y < 0 || x >= gw || y >= gh) continue; const d = Math.hypot(i, j), v = h * Math.exp(-d * d / (5 + h * .22)), o = y * gw + x; want[o] = Math.max(want[o], Math.min(base[o], .7) + v); if (p === best) hotTo[o] = Math.max(hotTo[o], 1 - Math.min(1, Math.max(0, (d - 1.6) / 1.2))); } }); wake(); };
  day.addEventListener('change', () => { size(true); wake(); }); new ResizeObserver(() => size()).observe(cv); size();
  return { lift, spot, lean: (v) => { if (still) return; leanTo = v; wake(); }, high: (p) => { const [x, y] = spots[p]; return now[Math.floor(gh / 2 - y) * gw + Math.floor(x + gw / 2)]; } };
}

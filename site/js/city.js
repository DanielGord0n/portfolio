// Rome around the walk, drawn from OpenStreetMap footprints and heights (tools/city.mjs). Plain WebGL2, no library.
// Metres, x east, y north, z up. `draw(state)` renders one frame; js/open.js decides what the camera does.
const V = `#version 300 es
layout(location=0) in vec3 p;layout(location=1) in vec4 n;layout(location=2) in float d;
uniform mat4 vp,sun;uniform float grow;out vec3 w,nn;out vec4 s;out float m,k;
void main(){float g=clamp((grow-d)/260.,0.,1.);g=1.-pow(1.-g,3.);w=vec3(p.xy,p.z*g);nn=n.xyz;m=n.w;k=g;s=sun*vec4(w+nn*.9,1.);gl_Position=vp*vec4(w,1.);}`;
const LIT = `uniform vec3 eye,bg,sky,lamp,L,wallC,markC[3],path;uniform float lit[3],haze;uniform highp sampler2DShadow sh;
float shade(vec4 s){vec3 q=s.xyz/s.w*.5+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 1.;
#ifdef LITE
return texture(sh,vec3(q.xy,q.z-.002));
#else
float t=0.,e=1.1/2048.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)t+=texture(sh,vec3(q.xy+vec2(i,j)*e,q.z-.0012));return t/9.;
#endif
}
vec3 fog(vec3 c,vec3 w){float f=1.-exp(-pow(max(0.,length(w-eye)-haze*.55)/haze,1.6));return mix(c,bg,f);}`;
const F = `#version 300 es
precision highp float;in vec3 w,nn;in vec4 s;in float m,k;out vec4 o;${LIT}
void main(){int i=int(m+.5)-1;float on=i<0?0.:lit[i];vec3 a=i<0?wallC:mix(wallC,markC[i],on);vec3 N=normalize(nn);float up=N.z;
float dist=length(w-eye),near=1.-smoothstep(170.,480.,dist),line=1.;
if(up<.5){vec2 q=vec2(dot(w.xy,vec2(-N.y,N.x))/3.5,w.z/3.7),f=fract(q);float e=.04+dist*.0004;vec2 b=smoothstep(vec2(.3-e,.26-e),vec2(.3+e,.26+e),f)*(1.-smoothstep(vec2(.7-e,.76-e),vec2(.7+e,.76+e),f));line=1.-.36*b.x*b.y*near;
if(i==0)line=1.;if(i==1){line=1.;if(w.z>24.){float c=smoothstep(.22,.3,abs(f.x-.5));line=mix(1.,.35,c*near);}}
if(i==2){line=1.;vec2 r=w.xy-vec2(640.,-588.);if(dot(r,N.xy)>0.&&length(r)>62.){float a2=atan(r.y,r.x)*12.732,z=w.z/10.6,x=abs(fract(a2)-.5),y=fract(z);float e2=.03+dist*.00012;float arch=z<3.?(1.-smoothstep(.27-e2,.27+e2,y<.52?x:length(vec2(x,(y-.52)*.75))))*smoothstep(.06,.1,y):(1.-smoothstep(.1,.14,x))*step(.4,y)*step(y,.7);line=1.-.8*arch;}}}
float ao=mix(.42,1.,smoothstep(-1.,17.,w.z));vec3 c=a*(mix(sky,vec3(dot(sky,vec3(.333))),on*.8)*(.62+.38*up)*ao+lamp*max(dot(N,L),0.)*shade(s))*line;
vec3 H=normalize(L+normalize(eye-w));c+=lamp*pow(max(dot(N,H),0.),40.)*.12*on;o=vec4(fog(c,w),1.);}`;
const GV = `#version 300 es
layout(location=0) in vec2 q;uniform mat4 vp,sun;uniform vec4 box;out vec3 w;out vec2 uv;out vec4 s;
void main(){uv=q;w=vec3(mix(box.xy,box.zw,q),0.);s=sun*vec4(w,1.);gl_Position=vp*vec4(w,1.);}`;
const GF = `#version 300 es
precision highp float;in vec3 w;in vec2 uv;in vec4 s;out vec4 o;${LIT}
uniform sampler2D map;uniform vec3 groundC,streetC,parkC;uniform vec3 me;uniform float ring;
void main(){vec3 t=texture(map,uv).rgb;vec3 a=mix(mix(groundC,parkC,t.g),streetC,t.r);vec3 c=a*(sky*.8+lamp*L.z*shade(s));
float d=length(w.xy-me.xy);c=mix(c,path,me.z*(1.-smoothstep(1.,2.,abs(d-ring)))*.8*(1.-smoothstep(40.,150.,ring)));o=vec4(fog(c,w),1.);}`;
const RV = `#version 300 es
layout(location=0) in vec4 p;uniform mat4 vp;uniform float wide;out float a;out vec3 w;void main(){a=p.z;vec2 q=p.xy;w=vec3(q,.6);gl_Position=vp*vec4(w,1.);}`;
const RF = `#version 300 es
precision highp float;in float a;in vec3 w;out vec4 o;uniform vec3 path,eye;uniform float at,al,haze;void main(){if(a>at)discard;float f=exp(-pow(max(0.,length(w-eye)-haze*.55)/haze,1.6));o=vec4(path,al*f*smoothstep(-20.,60.,a+20.));}`;
const DV = `#version 300 es
layout(location=0) in vec2 q;uniform mat4 vp;uniform vec3 me;uniform vec3 rt,uu;uniform float r;out vec2 c;void main(){c=q;gl_Position=vp*vec4(vec3(me.xy,3.)+(rt*q.x+uu*q.y)*r,1.);}`;
const DF = `#version 300 es
precision highp float;in vec2 c;out vec4 o;uniform vec3 path,core;uniform float al;void main(){float d=length(c);float a=1.-smoothstep(.36,.4,d);float h=exp(-d*d*5.)*.55*(1.-smoothstep(.8,1.,d));o=vec4(mix(path,core,1.-smoothstep(.2,.24,d)),max(a,h)*al);}`;

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let t = 0; for (let k = 0; k < 4; k++) t += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = t; } return o; };
const look = (e, t, u) => { const f = norm([e[0] - t[0], e[1] - t[1], e[2] - t[2]]), r = norm(cross(u, f)), v = cross(f, r); return [new Float32Array([r[0], v[0], f[0], 0, r[1], v[1], f[1], 0, r[2], v[2], f[2], 0, -dot(r, e), -dot(v, e), -dot(f, e), 1]), r, v]; };
const persp = (fov, asp, n, f, sx, sy) => { const g = 1 / Math.tan(fov / 2); return new Float32Array([g / asp, 0, 0, 0, 0, g, 0, 0, sx, -sy, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
const ortho = (r, n, f) => new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);

export async function read(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(r.status);
  let buf = await r.arrayBuffer(); const h = new Uint8Array(buf, 0, 2);
  if (h[0] === 0x1f && h[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const a = new Int16Array(buf); let i = 0; const polys = [], list = () => Array.from({ length: a[i++] }, () => { const n = a[i++], o = []; for (let k = 0; k < n; k++) o.push([a[i++] / 10, a[i++] / 10]); return o; });
  for (let n = a[i++]; n--;) { const p = { h: a[i++] / 10, b: a[i++] / 10, m: a[i++], r: [] }, c = Array.from({ length: a[i++] }, () => a[i++]); for (const k of c) p.r.push(Array.from({ length: k }, () => [a[i++] / 10, a[i++] / 10])); const t = a[i++]; p.t = a.subarray(i, i + t); i += t; polys.push(p); }
  const streets = [list(), list(), list()], parks = list(); let route = list()[0]; for (let n = 0; n < 3; n++) route = [route[0], ...route.slice(1).flatMap((b, k) => { const a = route[k]; return [[a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]]; }), route.at(-1)]; // round the corners
  const acc = [0]; for (let k = 1; k < route.length; k++) acc.push(acc[k - 1] + Math.hypot(route[k][0] - route[k - 1][0], route[k][1] - route[k - 1][1]));
  return { polys, streets, parks, route, acc, length: acc.at(-1) };
}
export const along = ({ route, acc, length }, d) => { d = Math.max(0, Math.min(length, d)); let i = 1; while (i < acc.length - 1 && acc[i] < d) i++; const t = (d - acc[i - 1]) / (acc[i] - acc[i - 1] || 1), a = route[i - 1], b = route[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };

// lite, for phones: fewer buildings, a smaller shadow map read once per pixel, and fewer pixels.
export function city(cv, data, colors, lite = false) {
  const gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('no webgl2');
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, lite ? s.replace('precision highp float;', 'precision highp float;\n#define LITE\n') : s); gl.compileShader(x); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(gl.getAttachedShaders(p)[1]) || gl.getShaderInfoLog(gl.getAttachedShaders(p)[0]) || gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const P = { b: prog(V, F), g: prog(GV, GF), r: prog(RV, RF), d: prog(DV, DF), s: prog(V, '#version 300 es\nprecision mediump float;void main(){}') };
  // buildings
  const v = [], start = data.route[0], by = data.route.filter((_, i) => i % 6 === 0);
  for (const p of data.polys) {
    const c = p.r[0], cx = c.reduce((t, q) => t + q[0], 0) / c.length, cy = c.reduce((t, q) => t + q[1], 0) / c.length, d = Math.hypot(cx - start[0], cy - start[1]) * .9 + (Math.abs(cx * 7.3 + cy * 3.1) % 60), flat = p.r.flat(); if (lite && !p.m && by.every((q) => Math.hypot(cx - q[0], cy - q[1]) > 330)) continue;
    const put = (x, y, z, a, b, u) => v.push(x, y, z, a, b, u, p.m, d);
    for (const i of p.t) put(flat[i][0], flat[i][1], p.h, 0, 0, 1);
    p.r.forEach((r, k) => { let A = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) A += r[j][0] * r[i][1] - r[i][0] * r[j][1]; const sg = (A > 0) === (k === 0) ? 1 : -1; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[j], b = r[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (b[1] - a[1]) / l * sg, y = -(b[0] - a[0]) / l * sg; for (const [q, z] of [[a, p.b], [b, p.b], [b, p.h], [a, p.b], [b, p.h], [a, p.h]]) put(q[0], q[1], z, x, y, 0); } });
  }
  const vao = (arr, attrs, stride) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW); let o = 0; attrs.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, o * 4); o += n; }); return { a, n: arr.length / stride }; };
  const B = vao(v, [3, 4, 1], 8), Q = vao([0, 0, 1, 0, 0, 1, 1, 1], [2], 2), D = vao([-1, -1, 1, -1, -1, 1, 1, 1], [2], 2), rv = [];
  data.route.forEach((p, i, r) => { const a = r[Math.max(0, i - 1)], b = r[Math.min(r.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / l * 1.5, y = (b[0] - a[0]) / l * 1.5; rv.push(p[0] + x, p[1] + y, data.acc[i], 0, p[0] - x, p[1] - y, data.acc[i], 1); });
  const R = vao(rv, [4], 4);
  // the ground: streets in red, parks in green
  const box = [-1500, -1350, 1500, 1150], S = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), lite ? 2048 : 4096), g2 = Object.assign(document.createElement('canvas'), { width: S, height: S }), g = g2.getContext('2d'), sx = S / (box[2] - box[0]), sy = S / (box[3] - box[1]);
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.setTransform(sx, 0, 0, sy, -box[0] * sx, -box[1] * sy); g.fillStyle = '#0f0'; g.beginPath(); for (const p of data.parks) { p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); } g.fill('nonzero');
  g.lineCap = g.lineJoin = 'round'; data.streets.forEach((l, i) => { g.strokeStyle = ['#f00', '#c00', '#700'][i]; g.lineWidth = [13, 7, 3][i]; g.beginPath(); for (const p of l) p.forEach((q, k) => (k ? g.lineTo(...q) : g.moveTo(...q))); g.stroke(); });
  const map = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, map); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, g2); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); g2.width = 0;
  const SM = lite ? 1024 : 2048, dt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, dt); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM); for (const [k, x] of [['MIN_FILTER', gl.LINEAR], ['MAG_FILTER', gl.LINEAR], ['COMPARE_MODE', gl.COMPARE_REF_TO_TEXTURE], ['WRAP_S', gl.CLAMP_TO_EDGE], ['WRAP_T', gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], x);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dt, 0); gl.drawBuffers([gl.NONE]);
  let W = 1, H = 1; const size = (k = 1) => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, lite ? 1.5 : r.width > 1500 ? 1.4 : 1.75) * k; W = cv.width = Math.max(1, Math.round(r.width * d)); H = cv.height = Math.max(1, Math.round(r.height * d)); }; size();
  gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  return {
    size,
    // s: { at: [x, y], z, dist, az, pitch, grow, walked, me: [x, y], ring, lit: [3], shift }
    draw(s) {
      const c = colors(), rad = Math.PI / 180, az = s.az * rad, pt = s.pitch * rad, dir = [Math.sin(az) * Math.cos(pt), Math.cos(az) * Math.cos(pt), -Math.sin(pt)], t = [s.at[0], s.at[1], s.z || 0], asp = W / H, dist = s.dist * (asp < 1 ? 1.5 : 1), eye = t.map((q, i) => q - dir[i] * dist), up = [Math.sin(az) * Math.sin(pt), Math.cos(az) * Math.sin(pt), Math.cos(pt)];
      const [view, rt, uu] = look(eye, t, up), vp = mul(persp(.62, asp, 4, 6000, 0, s.shift || 0), view), rs = Math.max(260, dist * 1.5), L = norm(c.L);
      const [sv0] = look([L[0] * 900, L[1] * 900, L[2] * 900], [0, 0, 0], [0, 0, 1]), step = rs * 2 / SM, fx = t[0] + dir[0] * dist * .25, fy = t[1] + dir[1] * dist * .25; // follow the camera in whole shadow pixels, so edges don't crawl
      const lx = Math.round((sv0[0] * fx + sv0[4] * fy) / step) * step, ly = Math.round((sv0[1] * fx + sv0[5] * fy) / step) * step, sv = new Float32Array(sv0); sv[12] = -lx; sv[13] = -ly; const sun = mul(ortho(rs, -2200, 3200), sv);
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(P.s.p); gl.uniformMatrix4fv(P.s.u.vp, false, sun); gl.uniform1f(P.s.u.grow, s.grow); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); gl.bindVertexArray(B.a); gl.drawArrays(gl.TRIANGLES, 0, B.n); gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(...c.bg, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const haze = Math.max(900, dist * 2.1), common = ({ p, u }) => { gl.useProgram(p); gl.uniformMatrix4fv(u.vp, false, vp); u.sun && gl.uniformMatrix4fv(u.sun, false, sun); gl.uniform3fv(u.eye, eye); gl.uniform3fv(u.bg, c.bg); gl.uniform3fv(u.sky, c.sky); gl.uniform3fv(u.lamp, c.lamp); gl.uniform3fv(u.L, L); gl.uniform1f(u.haze, haze); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dt); gl.uniform1i(u.sh, 1); };
      common(P.b); gl.uniform1f(P.b.u.grow, s.grow); gl.uniform3fv(P.b.u.wallC, c.wall); gl.uniform3fv(P.b.u.markC, [...c.mark, ...c.mark, ...c.mark]); gl.uniform1fv(P.b.u.lit, s.lit); gl.bindVertexArray(B.a); gl.drawArrays(gl.TRIANGLES, 0, B.n);
      common(P.g); gl.uniform4fv(P.g.u.box, box); gl.uniform3fv(P.g.u.groundC, c.ground); gl.uniform3fv(P.g.u.streetC, c.street); gl.uniform3fv(P.g.u.parkC, c.park); gl.uniform3fv(P.g.u.path, c.path); gl.uniform3f(P.g.u.me, ...s.me, s.walked > 0 ? 1 : 0); gl.uniform1f(P.g.u.ring, s.ring); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, map); gl.uniform1i(P.g.u.map, 0); gl.bindVertexArray(Q.a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.BLEND); gl.depthMask(false); for (const [on, al] of [[false, .28], [true, 1]]) { on ? gl.enable(gl.DEPTH_TEST) : gl.disable(gl.DEPTH_TEST); gl.useProgram(P.r.p); gl.uniformMatrix4fv(P.r.u.vp, false, vp); gl.uniform3fv(P.r.u.path, c.path); gl.uniform3fv(P.r.u.eye, eye); gl.uniform1f(P.r.u.haze, haze); gl.uniform1f(P.r.u.at, s.walked); gl.uniform1f(P.r.u.al, al); gl.bindVertexArray(R.a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, R.n); }
      gl.disable(gl.DEPTH_TEST); if (s.walked > 0) { gl.useProgram(P.d.p); gl.uniformMatrix4fv(P.d.u.vp, false, vp); gl.uniform3f(P.d.u.me, ...s.me, 0); gl.uniform3fv(P.d.u.rt, rt); gl.uniform3fv(P.d.u.uu, uu); gl.uniform1f(P.d.u.r, dist * .042); gl.uniform3fv(P.d.u.path, c.path); gl.uniform3fv(P.d.u.core, c.core); gl.uniform1f(P.d.u.al, 1); gl.bindVertexArray(D.a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      gl.depthMask(true);
    },
  };
}

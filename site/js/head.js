// The 3D head: loads the packed model and draws it. Based on Google GNM v4 (Apache License 2.0), see tools/head/README.md.
// A 3D me, drawn with WebGL 2. The face is a mesh with 62 shapes it can blend; the hair, skin and jacket carry their own pictures.
import { webgl2 } from './gl.js?v=29';
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t;

const NOISE = `float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}`;
const COMMON = `#version 300 es
precision highp float;precision highp int;
uniform mat3 uR;uniform vec3 uT;uniform vec4 uProj;uniform mat3 uHead;uniform vec3 uPivot;uniform mat3 uBody;uniform vec3 uShift;uniform float uDeep,uOpen;
vec4 toClip(vec3 p){vec3 q=uR*p+uT;return vec4(uProj.x*q.x+uProj.z*q.z,uProj.y*q.y+uProj.w*q.z,q.z*1.02-.0202*2.,q.z);}
vec3 turn(vec3 p,float w){mat3 h=mat3(mix(vec3(1,0,0),uHead[0],w),mix(vec3(0,1,0),uHead[1],w),mix(vec3(0,0,1),uHead[2],w));return uBody*(h*(p-uPivot)+uPivot-vec3(0,-.3,-.1))+vec3(0,-.3,-.1)+uShift;}
vec3 turnN(vec3 n,float w){return normalize(uBody*(mat3(mix(vec3(1,0,0),uHead[0],w),mix(vec3(0,1,0),uHead[1],w),mix(vec3(0,0,1),uHead[2],w))*n));}`;
const FRAG = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;out vec4 o;
vec3 lin(vec3 c){return pow(c,vec3(2.2));}vec4 put(vec3 c,float a){return vec4(pow(max(c,0.),vec3(1./2.2))*a,a);}
uniform vec3 uSH[9];uniform vec3 uRim;uniform vec3 uEye0;
vec3 light(vec3 n){return max(uSH[0]+uSH[1]*n.x+uSH[2]*n.y+uSH[3]*n.z+uSH[4]*n.x*n.y+uSH[5]*n.y*n.z+uSH[6]*(3.*n.z*n.z-1.)+uSH[7]*n.x*n.z+uSH[8]*(n.x*n.x-n.y*n.y),vec3(.12));}
${NOISE}`;
const SKIN_V = COMMON + `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 uv;layout(location=3)in vec4 a;layout(location=4)in vec3 p0;layout(location=5)in vec3 n0;
centroid out vec2 vU;centroid out vec3 vN,vN0,vP,vW;centroid out vec4 vA;out vec3 vR;
void main(){float w=mix(1.,smoothstep(-.165,-.075,p0.y),a.x);vec3 q=turn(p+n*.0004*uDeep*(1.-a.w)-vec3(0.,.0022*(a.z+.62*uOpen*(1.-a.z))*uDeep,0.),w);vW=q;vP=p;vR=p0;vN=turnN(n,w);vN0=n0;vU=uv;vA=a;gl_Position=toClip(q);float in_=max(uDeep,a.z);if(in_>0.){vec4 g=toClip(q+normalize(q+transpose(uR)*uT)*.018*in_);gl_Position.z=g.z/g.w*gl_Position.w;}}`;
const SKIN_F = FRAG + `centroid in vec2 vU;centroid in vec3 vN,vN0,vP,vW;centroid in vec4 vA;uniform sampler2D uTex,uLids;uniform vec4 uBox;uniform vec2 uShut;uniform float uPart;uniform vec3 uC0,uC1;uniform vec2 uEnd;in vec3 vR;
void main(){vec3 n=normalize(vN),n0=normalize(vN0);vec3 t=texture(uTex,vU).rgb;vec2 lb=(vU-uBox.xy)/(uBox.zw-uBox.xy);vec4 ld=texture(uLids,lb);if(lb.x>0.&&lb.y>0.&&lb.x<1.&&lb.y<1.)t=mix(t,ld.rgb,ld.a*smoothstep(.12,.75,vP.x>0.?uShut.x:uShut.y));vec3 c=lin(t);float cs=min(length((vR-uC0)*vec3(.8,1.,.6)),length((vR-uC1)*vec3(.8,1.,.6)));vec3 k0=(vR-uC0-vec3(-.0045,.0035,0.))*vec3(.62,.8,.2),k1=(vR-uC1-vec3(.0045,.0035,0.))*vec3(.62,.8,.2);float cq=1.-smoothstep(.003,.0125,min(length(k0),length(k1)));cq*=smoothstep(-.004,.001,max(uC0.x-vR.x,vR.x-uC1.x)+.35*max(0.,vR.y-uC0.y));vec3 lo=lin(textureLod(uTex,vU,log2(float(textureSize(uTex,0).x))-6.5).rgb);c*=mix(vec3(1.),clamp(vec3(.50,.27,.175)/lo,1.,4.),cq*.9);
vec3 r=clamp(light(n)/light(n0),.45,1.7);r=pow(r,vec3(mix(1.,1.7,smoothstep(.02,.05,vP.z+.03))));r=mix(r,max(r,vec3(.86)),1.-smoothstep(.016,.028,length((vR-.5*(uC0+uC1))*vec3(.8,1.2,.4))));r=mix(r,clamp(r,.93,1.03),(1.-smoothstep(.006,.019,min(length((vR-uC0)*vec3(.9,1.,.5)),length((vR-uC1)*vec3(.9,1.,.5)))))*.9);vec3 v=normalize(uEye0-vW);
vec3 h=normalize(v+normalize(vec3(-.25,.55,.8))),h0=h;float s=pow(max(dot(n,h),0.),26.)-pow(max(dot(n0,h),0.),26.);
c*=r;c*=1.-vec3(.22,.28,.30)*smoothstep(-.05,.75,-n0.y)*smoothstep(-.018,-.04,vR.y-uC0.y);c+=vec3(.05)*s*(1.-vA.z);
float f=pow(1.-max(dot(n,v),0.),4.);c+=uRim*f*(1.-vA.z)*smoothstep(-.2,.5,n.y+.35*abs(n.x));
c=mix(c,vec3(.012,.008,.006),vA.y);
float rim=vA.w*uPart*smoothstep(.0005,.0075,min(vR.x-uC0.x,uC1.x-vR.x));c*=mix(vec3(1.),vec3(.55,.30,.30),rim*rim);c=mix(c,min(c,vec3(.23,.075,.07)),smoothstep(.12,.6,rim));float deep=vA.z*(1.-smoothstep(-.004,.016,vP.z));float nos=step(-.055,vP.y);c=mix(c,mix(mix(vec3(.018,.0050,.0042),vec3(.085,.024,.022),1.-smoothstep(.001,.0125,min(vP.x-uEnd.x,uEnd.y-vP.x))),vec3(.040,.013,.011),nos),nos>.5?smoothstep(.1,1.,vA.z)*.8:clamp(deep*1.2+smoothstep(.3,1.,vA.z)*.95,0.,1.));
o=put(c,1.);}`;
const EYE_F = FRAG + `centroid in vec2 vU;centroid in vec3 vN,vN0,vP,vW;centroid in vec4 vA;uniform vec3 uJ;uniform mat3 uGaze;uniform vec2 uLid;uniform mat3 uHeadF;
void main(){vec3 d=normalize(vP-uJ);vec3 e=transpose(uGaze)*d;vec3 v=normalize(uEye0-vW);vec3 ve=transpose(uGaze)*(transpose(uHeadF)*v);
float r=length(e.xy);vec2 q=e.xy;const float RI=.425;
// the iris sits a little behind the clear front of the eye
vec2 iq=q-(ve.xy-q)*.10*smoothstep(RI,0.,r)*1.2;float ir=length(iq)/RI;float an=atan(iq.y,iq.x);
vec3 scl=vec3(.33,.272,.262);scl=mix(scl,vec3(.40,.20,.17),smoothstep(.62,.95,abs(e.x))*.75);scl*=1.-.10*noise(q*22.);
float fib=noise(vec2(an*9.,ir*2.6))*.55+noise(vec2(an*23.,ir*4.+7.))*.45;
vec3 iris=mix(vec3(.060,.029,.014),vec3(.026,.0135,.0085),smoothstep(.45,1.,ir));iris*=.55+.85*fib;iris*=mix(.42,1.2,smoothstep(.45,-.7,iq.y/RI));
float pup=smoothstep(.44,.26,ir);iris=mix(iris,vec3(.006,.0045,.004),pup*.92);
iris*=1.-.6*smoothstep(.76,1.02,ir);
float k=smoothstep(RI+.04,RI-.035,r);vec3 c=mix(scl,iris,k);
// the lids shade the eye
float dx=vP.x-uJ.x,up=(uLid.x-26.*dx*dx-vP.y)*1000.,lo=(vP.y-uLid.y-16.*dx*dx)*1000.;float ao=mix(.06,1.,smoothstep(.35,2.1,up)*.6+smoothstep(1.2,4.6,up)*.4)*mix(.5,1.,smoothstep(-.4,1.5,lo));ao*=mix(1.,.45,smoothstep(.45,.85,abs(e.x)));c*=ao;
vec3 nn=normalize(uHeadF*(uGaze*normalize(e+vec3(e.xy*.55*smoothstep(RI+.12,0.,r),0.))));
vec3 rf=reflect(-v,nn);vec3 L=normalize(vec3(.10,.34,1.));float s=smoothstep(.972,.996,dot(rf,L));s*=.75+.5*noise(rf.xy*26.);
float win=smoothstep(.03,.0,abs(dot(rf,normalize(vec3(1.,.12,-.36)))))*smoothstep(.30,.55,rf.y)*smoothstep(.75,.55,rf.y);
c+=vec3(.24,.27,.30)*s*smoothstep(.3,1.6,up)+vec3(.09,.11,.14)*win*k*smoothstep(.6,2.,up);
c+=vec3(.035,.04,.048)*smoothstep(.25,.9,rf.y)*k*smoothstep(.4,2.5,up);
o=put(c,1.);}`;
const MOUTH_F = FRAG + `centroid in vec2 vU;centroid in vec3 vN,vN0,vP,vW;centroid in vec4 vA;in vec3 vR;uniform vec3 uC0,uC1;uniform float uTongue;uniform vec2 uLip;
void main(){vec3 n=normalize(vN);vec3 v=normalize(uEye0-vW);vec3 t=mix(vec3(.80,.67,.53),vec3(.42,.14,.12),vA.w);if(uTongue>.5)t=vec3(.52,.19,.165)*(.85+.3*noise(vP.xz*1800.));
t*=mix(1.,.74,uTongue>.5?0.:smoothstep(.62,1.,vA.y)*(1.-vA.w));float low=vA.z,dt=(uLip.x-vP.y)*1000.,db=(vP.y-uLip.y)*1000.,gap=clamp((uLip.x-uLip.y)*1000.,0.,14.);
float ao=smoothstep(-.034,.014,vP.z);ao*=ao;float a1=mix(.34,1.,smoothstep(-.5,3.,dt)),a2=mix(.30,.82,smoothstep(-.6,3.2,db));
ao*=uTongue>.5?.85*mix(.35,1.,smoothstep(1.,7.,dt)):mix(a1,a2,low);float wd=uTongue>.5?1.-smoothstep(.004,.019,abs(vP.x)):1.-smoothstep(.007,.023,abs(vP.x));ao*=mix(uTongue>.5?.085:.3,1.,wd);ao*=mix(.6,1.,smoothstep(0.,5.,gap));
float nz=max(dot(n,normalize(v+vec3(0.,.25,0.))),0.);float k=uTongue>.5?ao*(.3+.7*nz):ao*(.55+.45*nz);vec3 c=t*pow(vec3(k),vec3(.86,1.08,1.16));c=max(c,vec3(.018,.005,.0042));
float s=pow(max(dot(n,normalize(v+vec3(-.1,.5,.6))),0.),40.);c+=vec3(.06)*s*ao;float ed=min(vP.x-uC0.x,uC1.x-vP.x);c=mix(vec3(.085,.024,.022),c,smoothstep(.004,.0125,ed));o=put(c,1.);}`;
const SHEET_V = COMMON + `layout(location=0)in vec3 p;layout(location=2)in vec2 uv;uniform float uIsHead,uScale,uTime;out vec2 vU;out vec3 vW;out vec3 vP;
void main(){vec3 q=p*uScale;vP=q;float tip=smoothstep(.07,-.05,q.y)*uIsHead;q.x+=tip*.0012*sin(uTime*.9+q.y*40.);vW=turn(q,uIsHead);vU=uv;gl_Position=toClip(vW);}`;
const SHEET_F = FRAG + `in vec2 vU;in vec3 vW,vP;uniform sampler2D uTex;uniform float uCut,uIsHead;uniform vec3 uTint;
void main(){vec4 t=texture(uTex,vU);if(uCut>0.?t.a<uCut:t.a<.004)discard;vec3 c=lin(t.rgb)*uTint;float e=smoothstep(.95,.35,t.a);c+=uRim*.35*e*uIsHead;o=put(c,uCut>0.?1.:t.a);}`;
const BACK_V = COMMON + `layout(location=0)in vec3 a;layout(location=1)in vec3 b;uniform float uTime,uWide;uniform int uLen,uCopy;out float vT,vS,vId;out vec3 vD;
void main(){int s=gl_VertexID/2%2,e=gl_VertexID&1;}`;

function program(gl, v, f) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, k); }
  return { p, u };
}
const HAIR_V = COMMON + `layout(location=0)in vec3 p;layout(location=1)in vec3 d;layout(location=2)in vec3 i;uniform float uWide,uTime;out float vS;out float vR;out float vT;out vec3 vD,vW;
void main(){vec3 q=turn(p,1.),q2=turn(p+d*.004,1.);vec3 e=normalize(uEye0V()-q);vec3 s=normalize(cross(q2-q,e));vD=normalize(q2-q);float w=uWide*(1.-.65*i.y*i.y);q+=s*i.x*w;vS=i.x;vT=i.y;vR=i.z;vW=q;gl_Position=toClip(q);}`.replace('uEye0V()', '(-(transpose(uR)*uT))');
const HAIR_F = FRAG + `in float vS,vR,vT;in vec3 vD,vW;void main(){vec3 v=normalize(uEye0-vW),l=normalize(vec3(-.2,.8,.5)),h=normalize(v+l);float t=dot(vD,h),s=pow(sqrt(max(1.-t*t,0.)),70.);
vec3 c=mix(vec3(.011,.0065,.0045),vec3(.072,.045,.029),vR*vR);c*=.6+.6*vT;c+=vec3(.05,.037,.027)*s*(.4+.6*vR);o=put(c,1.);}`;

const rot = (yaw, pitch, roll = 0) => { // column-major
  const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch), e = Math.cos(roll), f = Math.sin(roll);
  const m = [[a, b * d, b * c], [0, c, -d], [-b, a * d, a * c]], z = [[e, -f, 0], [f, e, 0], [0, 0, 1]], o = new Float32Array(9);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) { let s = 0; for (let j = 0; j < 3; j++) s += m[r][j] * z[j][k]; o[k * 3 + r] = s; } return o;
};
const picture = async (gl, url, aniso) => {
  const b = await createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); b.close?.(); return t;
};

export async function load(canvas, { base = '/media/me/', light = false } = {}) {
  const gl = webgl2(canvas, { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) throw Error('no webgl2');
  const small = light, an = gl.getExtension('EXT_texture_filter_anisotropic');
  const [buf, tSkin, tHair, tCloth, tLids] = await Promise.all([fetch(`${base}head-4.bin.gz`).then(r => { if (!r.ok) throw Error(r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }), ...[small ? 'skin-s' : 'skin', 'hair', 'cloth', 'lids'].map(n => picture(gl, `${base}${n}-${n.startsWith('skin') ? 5 : 4}.webp`, an))]);
  const hl = new Uint32Array(buf, 0, 1)[0], H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), T = { u1: Uint8Array, u2: Uint16Array, i2: Int16Array };
  // numbers are stored as steps from the last one, low bytes then high bytes, because that zips well
  const steps = (n, k, sum = true) => { const b = part(n), c = b.length / 2, m = c / k, o = new Int32Array(c); for (let a = 0; a < k; a++) for (let i = 0, v = 0; i < m; i++) { const j = a * m + i, x = (b[j] | b[c + j] << 8) << 16 >> 16; v = sum ? v + x << 16 >> 16 : x; o[i * k + a] = v; } return o; };
  const part = n => { const [o, c, t] = H.parts[n]; return new T[t](buf, 4 + hl + o, c); };
  const Q = H.q, base0 = Float32Array.from(steps('pos', 3), x => x * Q), nv = base0.length / 3, src = part('src'), uv = part('uv'), idx = Uint16Array.from(steps('idx', 3)), attr = part('attr'), rv = src.length;
  const P = new Float32Array(base0), N = new Float32Array(nv * 3), outP = new Float32Array(rv * 3), outN = new Float32Array(rv * 3), tri = new Uint16Array(H.counts[0]); for (let i = 0; i < tri.length; i++) tri[i] = src[idx[i]];
  const mtri = new Uint16Array(H.counts[3] + H.counts[4]), m0 = H.counts[0] + H.counts[1] + H.counts[2]; for (let i = 0; i < mtri.length; i++) mtri[i] = src[idx[m0 + i]];
  const DI = steps('di', 1, false), DV = steps('dv', 3, false), shapes = {}; let so = 0; for (const [n, c, s] of H.shapes) { shapes[n] = { o: so, c, s }; for (let i = so + 1; i < so + c; i++) DI[i] += DI[i - 1]; so += c; }
  const normals = tri => { for (let i = 0; i < tri.length; i += 3) { const a = tri[i] * 3, b = tri[i + 1] * 3, c = tri[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; N[a] += x; N[a + 1] += y; N[a + 2] += z; N[b] += x; N[b + 1] += y; N[b + 2] += z; N[c] += x; N[c + 1] += y; N[c + 2] += z; } };
  const unit = () => { for (let i = 0; i < N.length; i += 3) { const l = 1 / (Math.hypot(N[i], N[i + 1], N[i + 2]) || 1); N[i] *= l; N[i + 1] *= l; N[i + 2] *= l; } };
  const spread = (a, o) => { for (let i = 0, j = 0; i < rv; i++, j += 3) { const s = src[i] * 3; o[j] = a[s]; o[j + 1] = a[s + 1]; o[j + 2] = a[s + 2]; } };
  normals(tri); normals(mtri); unit(); spread(P, outP); spread(N, outN);
  const [, , JL, JR] = H.joints, lids = [H.lids.slice(0, 2), H.lids.slice(2)]; // points on the lids, so the eyes know where to be in shade
  const VB = (loc, data, size, type, norm, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, type, norm, 0, 0); return b; };
  const IB = a => { const b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, a, gl.STATIC_DRAW); };
  const face = gl.createVertexArray(); gl.bindVertexArray(face); const bP = VB(0, outP, 3, gl.FLOAT, false, gl.DYNAMIC_DRAW), bN = VB(1, outN, 3, gl.FLOAT, false, gl.DYNAMIC_DRAW); VB(2, uv, 2, gl.UNSIGNED_SHORT, true);
  const at = new Uint8Array(rv * 4); for (let i = 0; i < rv; i++) for (let k = 0; k < 4; k++) at[i * 4 + k] = attr[src[i] * 4 + k]; VB(3, at, 4, gl.UNSIGNED_BYTE, true); VB(4, new Float32Array(outP), 3, gl.FLOAT, false); VB(5, new Float32Array(outN), 3, gl.FLOAT, false); IB(idx);
  const sheet = n => { const o = gl.createVertexArray(); gl.bindVertexArray(o); VB(0, Float32Array.from(steps(n + 'P', 3), x => x * Q), 3, gl.FLOAT, false); VB(2, part(n + 'U'), 2, gl.UNSIGNED_SHORT, true); const i = Uint16Array.from(steps(n + 'I', 3)); IB(i); return { o, n: i.length }; }, hair = sheet('hair'), cloth = sheet('cloth');
  // hair behind the photo's: each saved strand becomes a few
  const back = gl.createVertexArray(); let backN; { const s = steps('back', 3, false), L = H.backLen, Q = H.backStep, n = s.length / 3 / L, copies = small ? 2 : 4, _ = (() => { for (let i = 0; i < s.length; i += 3) if (i / 3 % L) for (let a = 0; a < 3; a++) s[i + a] += s[i + a - 3]; })(), vp = new Float32Array(n * copies * L * 2 * 3), vd = new Float32Array(vp.length), vi = new Float32Array(vp.length), ix = new Uint32Array(n * copies * (L - 1) * 6); let k = 0, q = 0, seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let c = 0; c < copies; c++) for (let a = 0; a < n; a++) { const ox = (rnd() - .5) * .003 * (c > 0), oy = (rnd() - .5) * .002 * (c > 0), oz = (rnd() - .5) * .003 * (c > 0), r = rnd(), st = k / 3; for (let i = 0; i < L; i++) { const j = (a * L + i) * 3, j1 = (a * L + Math.min(i + 1, L - 1)) * 3, j0 = (a * L + Math.max(i - 1, 0)) * 3; let dx = s[j1] - s[j0], dy = s[j1 + 1] - s[j0 + 1], dz = s[j1 + 2] - s[j0 + 2]; const l = Math.hypot(dx, dy, dz) || 1; for (const e of [-1, 1]) { vp[k] = s[j] * Q + ox; vp[k + 1] = s[j + 1] * Q + oy; vp[k + 2] = s[j + 2] * Q + oz; vd[k] = dx / l; vd[k + 1] = dy / l; vd[k + 2] = dz / l; vi[k] = e; vi[k + 1] = i / (L - 1); vi[k + 2] = r; k += 3; } } for (let i = 0; i < L - 1; i++) { const b = st + i * 2; ix[q++] = b; ix[q++] = b + 1; ix[q++] = b + 2; ix[q++] = b + 1; ix[q++] = b + 3; ix[q++] = b + 2; } }
    gl.bindVertexArray(back); VB(0, vp, 3, gl.FLOAT, false); VB(1, vd, 3, gl.FLOAT, false); VB(2, vi, 3, gl.FLOAT, false); IB(ix); backN = ix.length; }
  gl.bindVertexArray(null);
  const G = { skin: program(gl, SKIN_V, SKIN_F), eye: program(gl, SKIN_V, EYE_F), mouth: program(gl, SKIN_V, MOUTH_F), sheet: program(gl, SHEET_V, SHEET_F), back: program(gl, HAIR_V, HAIR_F) };
  const Rm = new Float32Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) Rm[c * 3 + r] = H.R[r][c]; const eye0 = [0, 1, 2].map(c => -(H.R[0][c] * H.t[0] + H.R[1][c] * H.t[1] + H.R[2][c] * H.t[2]));
  const SH = new Float32Array(H.sh.flat());
  const S = { w: {}, yaw: 0, pitch: 0, roll: 0, gx: 0, gy: 0, sway: 0, breath: 0, time: 0, rim: [0, 0, 0], frame: [0, 60, 1122, 1182] };
  let proj = [1, 1, 0, 0], key = '';
  const setFrame = () => { const [x0, y0, x1, y1] = S.frame, w = canvas.width, h = canvas.height, s = Math.min(w / (x1 - x0), h / (y1 - y0)), cx = (x0 + x1) / 2, cy = S.anchor === 'bottom' ? y1 - h / s / 2 : (y0 + y1) / 2; proj = [2 * H.f * s / w, -2 * H.f * s / h, 2 * (H.c[0] - cx) * s / w, -2 * (H.c[1] - cy) * s / h]; };
  const shape = () => { P.set(base0); for (const n in S.w) { const w = S.w[n], s = shapes[n]; if (!s || Math.abs(w) < .002) continue; const k = w * s.s; for (let i = s.o, e = s.o + s.c; i < e; i++) { const j = DI[i] * 3, d = i * 3; P[j] += DV[d] * k; P[j + 1] += DV[d + 1] * k; P[j + 2] += DV[d + 2] * k; } } N.fill(0); normals(tri); normals(mtri); unit(); spread(P, outP); spread(N, outN); gl.bindBuffer(gl.ARRAY_BUFFER, bP); gl.bufferSubData(gl.ARRAY_BUFFER, 0, outP); gl.bindBuffer(gl.ARRAY_BUFFER, bN); gl.bufferSubData(gl.ARRAY_BUFFER, 0, outN); };
  const use = g => { gl.useProgram(g.p); const u = g.u; gl.uniformMatrix3fv(u.uR, false, Rm); gl.uniform3fv(u.uT, H.t); gl.uniform4fv(u.uProj, proj); gl.uniformMatrix3fv(u.uHead, false, head); gl.uniform3f(u.uPivot, 0, -.125, -.095); gl.uniformMatrix3fv(u.uBody, false, body); gl.uniform3f(u.uShift, 0, S.breath * .0024, 0); u.uSH && gl.uniform3fv(u.uSH, SH); u.uRim && gl.uniform3fv(u.uRim, S.rim); u.uEye0 && gl.uniform3fv(u.uEye0, eye0); u.uTime && gl.uniform1f(u.uTime, S.time); return u; };
  let head = rot(0, 0), body = rot(0, 0);
  const lip = () => H.lips.map(i => P[i * 3 + 1]);
  const lip0 = lip()[0] - lip()[1];
  const draw = () => {
    setFrame(); shape(); head = rot(S.yaw, S.pitch, S.roll); body = rot(S.sway, S.breath * .005, S.roll * .3); const now = H.cornerIds.flatMap(i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]);
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0);
    let u = use(G.skin), o = 0; const [c0, c1, c2, c3, c4] = H.counts; gl.bindVertexArray(face); gl.bindTexture(gl.TEXTURE_2D, tSkin); gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uLids, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tLids); gl.activeTexture(gl.TEXTURE0); gl.uniform4fv(u.uBox, H.lidBox); gl.uniform2f(u.uShut, S.w.eyes_closed_l || 0, S.w.eyes_closed_r || 0); const lp = lip(), part_ = clamp((lp[0] - lp[1] - lip0) * 1000 / 2.5); gl.uniform1f(u.uPart, part_); gl.uniform3fv(u.uC0, H.corners.slice(0, 3)); gl.uniform3fv(u.uC1, H.corners.slice(3)); gl.uniform2f(u.uEnd, now[0], now[3]); gl.uniform1f(u.uDeep, 0); gl.drawElements(gl.TRIANGLES, c0, gl.UNSIGNED_SHORT, 0); o = c0 * 2;
    u = use(G.eye); const gz = rot(S.gx, S.gy), hb = new Float32Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) hb[c * 3 + r] = body[r] * head[c * 3] + body[3 + r] * head[c * 3 + 1] + body[6 + r] * head[c * 3 + 2]; gl.uniformMatrix3fv(u.uHeadF, false, hb); gl.uniformMatrix3fv(u.uGaze, false, gz);
    [[JL, c1, 0], [JR, c2, 1]].forEach(([J, n, i]) => { gl.uniform3fv(u.uJ, J); gl.uniform2f(u.uLid, P[lids[i][0] * 3 + 1], P[lids[i][1] * 3 + 1]); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, o); o += n * 2; });
    u = use(G.mouth); gl.uniform1f(u.uOpen, S.open || 0); gl.uniform2fv(u.uLip, lip()); gl.uniform1f(u.uTongue, 0); gl.uniform3fv(u.uC0, now.slice(0, 3)); gl.uniform3fv(u.uC1, now.slice(3)); gl.uniform1f(u.uDeep, 1); if (part_ > .06) { gl.drawElements(gl.TRIANGLES, c3, gl.UNSIGNED_SHORT, o); o += c3 * 2; gl.uniform1f(u.uTongue, 1); gl.drawElements(gl.TRIANGLES, c4, gl.UNSIGNED_SHORT, o); }
    if (!S.noBack) { u = use(G.back); gl.bindVertexArray(back); gl.uniform1f(u.uWide, small ? .0005 : .00032); gl.drawElements(gl.TRIANGLES, backN, gl.UNSIGNED_INT, 0); }
    u = use(G.sheet); gl.uniform1i(u.uTex, 0); gl.uniform3f(u.uTint, 1, 1, 1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const [s, t, h, k] of [[cloth, tCloth, 0, H.clothScale * 1.5 / 1.5], [hair, tHair, 1, 1]]) { gl.bindVertexArray(s.o); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1f(u.uIsHead, h); gl.uniform1f(u.uScale, k); gl.uniform1f(u.uCut, .97); gl.drawElements(gl.TRIANGLES, s.n, gl.UNSIGNED_SHORT, 0); gl.uniform1f(u.uCut, 0); gl.depthMask(false); gl.drawElements(gl.TRIANGLES, s.n, gl.UNSIGNED_SHORT, 0); gl.depthMask(true); }
    gl.bindVertexArray(null);
  };
  return { S, draw, gl, H, shapes, P, lids };
}

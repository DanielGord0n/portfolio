// Toronto and its harbour, drawn from OpenStreetMap footprints and heights (tools/city). Plain WebGL2, no library.
// Metres from the CN Tower: x east, y north, z up. The tower itself is built from its published heights.
import { webgl2 } from './gl.js?v=33';
const NOISE = `float h1(float n){return fract(sin(n)*43758.5453);}float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;
// night: 0 is a misty morning, 1 is night
const AIR = `uniform float night,time;uniform vec3 eye;const vec3 SUN=vec3(.62,-.42,.36);
vec3 sky(vec3 d){float z=max(d.z,0.),west=.5+.5*dot(normalize(d.xy+1e-4),normalize(vec2(-.8,.6)));
vec3 day=mix(vec3(.66,.70,.69),vec3(.085,.215,.340),pow(z,.55));day+=vec3(.60,.27,.06)*pow(max(dot(d,normalize(SUN)),0.),5.)*.6;
vec3 nt=mix(vec3(.026,.066,.094),vec3(.0022,.0105,.0270),pow(z,.45));nt+=vec3(.36,.130,.028)*exp(-z*17.)*(.03+1.*west*west*west*west)+vec3(.050,.017,.010)*exp(-z*6.)*west*west;
return mix(day,nt,night);}
vec3 air(vec3 c,vec3 w){vec3 v=w-eye;float d=length(v);v/=d;float k=mix(17000.,11500.,night),low=exp(-max(w.z,0.)/mix(170.,260.,night)),f=1.-exp(-d/k*(.35+1.15*low));return mix(c,sky(normalize(vec3(v.xy,.02+abs(v.z)*.3))),clamp(f,0.,1.));}`;
const SH = `uniform highp sampler2DShadow shade;uniform mat4 sm;float sunlit(vec3 w,vec3 n){if(night>.97)return 0.;vec4 q=sm*vec4(w+n*3.,1.);vec3 c=q.xyz*.5+.5;if(any(lessThan(c,vec3(0.)))||any(greaterThan(c,vec3(1.))))return 1.;float s=0.;for(int i=0;i<4;i++)s+=texture(shade,vec3(c.xy+(vec2(i&1,i>>1)-.5)*.0007,c.z-.0012));return s*.25;}`;
const ZF = `#version 300 es
precision mediump float;void main(){}`;
const V = `#version 300 es
layout(location=0) in vec4 p;layout(location=1) in vec4 n;layout(location=2) in vec2 u;
uniform mat4 vp;uniform float flip;out vec3 w;flat out vec3 N;flat out float seed,H;out float U;
void main(){w=p.xyz*.2;H=p.w*.2;N=normalize(n.xyz);seed=n.w;U=u.x;vec3 q=w;if(flip<0.)q.z=-q.z;gl_Position=vp*vec4(q,1.);}`;
const F = `#version 300 es
precision highp float;in vec3 w;flat in vec3 N;flat in float seed,H;in float U;out vec4 o;uniform float flip,cost;${NOISE}${AIR}${SH}
void main(){if(flip<0.&&w.z<.2)discard;vec3 V=normalize(w-eye),L=normalize(SUN);float s=h1(seed+3.),s2=h1(seed*1.7+9.);
vec3 base=mix(vec3(.30,.32,.31),vec3(.62,.61,.57),s);bool glass=s2>.45&&H>40.;if(glass)base=mix(vec3(.10,.15,.14),vec3(.20,.27,.25),s);
vec3 c;float ao=mix(.45,1.,smoothstep(-2.,34.,w.z));
if(N.z>.5){vec3 r=mix(base,vec3(.40,.40,.38),.6)*.8*(.94+.08*vn(w.xy*.6)+.05*vn(w.xy*3.));c=r*mix(vec3(.34,.40,.44)+vec3(1.,.76,.46)*1.5*L.z*sunlit(w,N),vec3(.014,.030,.048),night);}
else{float fl=glass?3.9:3.2,cw=1.;vec2 q=vec2(U,w.z/fl),f=fract(q),id=floor(q),e=max(fwidth(q),1e-4);float fade=1.-smoothstep(.35,1.1,max(e.x,e.y));
vec2 a=glass?vec2(.05,.10):vec2(.2,.24),b=glass?vec2(.95,.86):vec2(.8,.80);vec2 m2=smoothstep(a-e,a+e,f)*(1.-smoothstep(b-e,b+e,f));float win=m2.x*m2.y,area=(b.x-a.x)*(b.y-a.y);win=mix(area,win,fade);
float part=.07+.27*h1(seed*.37+1.),r=h2(id+seed*7.3),fr=h2(vec2(id.y,seed*3.1));bool office=H>110.&&s2>.6;if(office)part=fr>.66?.80:.08;
float slow=floor(time*.05+r*9.),on=step(1.-part,h2(id*1.31+vec2(seed*2.7,slow*step(.93,r))));float room=.10+1.25*pow(h2(id+31.+seed),3.2);
float cool=step(.8,h1(seed+77.));vec3 warm=mix(vec3(1.,.60,.24),vec3(1.,.78,.48),h2(id+5.));vec3 tint=mix(warm,vec3(.70,.95,.82),office?.55*cool+.15:cool*.4);
float lit=mix(part*.42,on*room,fade)*win;if(w.z<4.5&&seed>90.)lit=max(lit,.45*step(.3,h1(floor(U*.4)+seed)));
vec3 R=reflect(V,N);R.z=abs(R.z);float fres=.06+.94*pow(1.-max(dot(-V,N),0.),5.);vec3 wall=base*(.86+.14*mix(.5,step(.5,fract(q.y)),fade));
float sun=max(dot(N,L),0.);sun*=sun>0.?sunlit(w,N):1.;vec3 dayL=vec3(.17,.235,.30)*ao+vec3(1.,.72,.40)*sun*1.55;vec3 nightL=vec3(.012,.026,.042)*mix(.6,1.,ao)+vec3(.085,.042,.014)*exp(-w.z/22.)+vec3(.10,.042,.016)*max(dot(N.xy,vec2(-.8,.6)),0.);
c=wall*mix(dayL,nightL,night);vec3 gl=mix(base*.35,sky(R)*mix(.95,.75,night),clamp(fres+(glass?.32:.12),0.,1.));c=mix(c,gl*mix(1.,.9,night),win*(glass?.9:.75));
c+=tint*lit*mix(.30,1.5,night);
float top=H-w.z;if(H>150.&&s>.55)c+=mix(vec3(.55,.95,.78),vec3(1.,.62,.25),step(.8,s))*smoothstep(6.,1.,top)*night*.32;}
o=vec4(air(c,w),1.);}`;
const TV = `#version 300 es
layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in float m;uniform mat4 vp;uniform float flip;out vec3 w,N;flat out float M;
void main(){w=p;N=n;M=m;vec3 q=p;if(flip<0.)q.z=-q.z;gl_Position=vp*vec4(q,1.);}`;
// 0 concrete, 1 lift shafts, 2 white metal, 3 glass, 4 dark underside, 5 red band, 6 light ring, 7 steel, 8 red suit, 9 skin, 10 hair and boots
const TF = `#version 300 es
precision highp float;in vec3 w,N;flat in float M;out vec4 o;uniform float flip,glow;${NOISE}${AIR}${SH}
void main(){vec3 n=normalize(N),V=normalize(w-eye),L=normalize(SUN);int k=int(M+.5);float a=atan(w.y,w.x),z=w.z;vec3 c,b=vec3(.5),em=vec3(0.);float gloss=.04;float px=length(fwidth(w));
if(k==0){float pour=abs(fract(z/6.1)-.5),st=fbm(vec2(a*14.+dot(w.xy,vec2(.9,-.7)),z*.045)),gr=vn(vec2(dot(w.xy,vec2(3.1,2.3)),z*2.6));b=vec3(.47,.445,.40)*(.74+.40*st)*(.94+.10*gr);b*=1.-.16*smoothstep(.46,.5,pour)*(1.-smoothstep(.4,2.5,px));
em+=b*((w.x<-55.?.35:1.)*vec3(.95,.62,.30)*(.60*exp(-z/55.)+.50*exp(-pow((z-318.)/26.,2.)))+(w.x<-55.?0.:1.)*vec3(.10,.72,.40)*(.34+.10*sin(z*.02+1.))*step(z,336.)+vec3(.95,.66,.36)*.55*step(366.,z)*exp(-(z-366.)/60.));}
if(k==1){float r=abs(fract(z/4.)-.5);b=vec3(.10,.13,.12);gloss=.35;float car=smoothstep(7.,0.,abs(z-mod(time*9.+floor(a*2.)*120.,330.)));em+=vec3(.10,.95,.52)*(.42+.5*smoothstep(.42,.5,r))*(.55+.45*smoothstep(0.,330.,z))+vec3(1.,.7,.35)*2.6*car;}
if(k==2){bool dome=w.x<-55.;vec2 dq=w.xy+vec2(168.,120.);float sm=dome?smoothstep(.46,.5,abs(fract(dq.x*.045+dq.y*.02)-.5))*(1.-smoothstep(1.,5.,px)):smoothstep(.47,.5,abs(fract(a*17.)-.5))*(1.-smoothstep(.1,.9,px));b=vec3(.80,.79,.74)*(1.-.18*sm);gloss=.16;em+=dome?b*vec3(.055,.06,.05)*(.12+.9*exp(-(z-30.)/14.)):b*(vec3(1.,.66,.34)*.24+vec3(.2,.75,.5)*.05)*(.62-.5*n.z)*(z>360.?.7:1.);}
if(k==3){vec2 q=vec2(a*22.9,z/1.75),f=fract(q),e=fwidth(q);float fr=max(smoothstep(.06+e.x,.06,f.x),0.)*(1.-smoothstep(.3,.8,e.x));b=vec3(.05,.07,.07);gloss=.45;float on=.55+.45*h2(floor(q*vec2(.5,1.)));em+=vec3(1.,.66,.30)*1.35*on*(1.-fr);b=mix(b,vec3(.4),fr);}
if(k==4){float rb=smoothstep(.40,.5,abs(fract(a*3.82)-.5));b=vec3(.16,.16,.15)*(1.-.5*rb);em+=vec3(1.,.60,.24)*(.10+.26*rb);}
if(k==5){b=vec3(.52,.05,.07);em+=vec3(1.,.12,.06)*.35;}if(k==6){b=vec3(.8);em+=vec3(1.,.62,.22)*3.2*glow;}if(k==7){b=vec3(.45,.47,.46);gloss=.25;em+=vec3(.05,.04,.03);}if(k==8){b=vec3(.66,.10,.035);em+=b*vec3(.62,.5,.42);}if(k==9){b=vec3(.58,.38,.27);em+=b*.4;}if(k==10){b=vec3(.045,.04,.04);em+=b*.4;}
float ao=k==4?.5:mix(.6,1.,smoothstep(-10.,60.,z));float under=n.z<-.2?.55:1.;vec3 dayL=(vec3(.30,.36,.40)*(.72+.28*n.z)*ao+vec3(1.05,.78,.46)*max(dot(n,L),0.)*sunlit(w,n)*1.35)*under;
c=b*mix(dayL,vec3(.018,.028,.023),night);vec3 R=reflect(V,n);R.z=abs(R.z);float fres=gloss+(1.-gloss)*pow(1.-max(dot(-V,n),0.),5.)*step(.05,gloss);c=mix(c,sky(R),clamp(fres,0.,.8)*(k==3?1.:.55));
c+=em*mix(k==6?.3:k>7?0.:.05,1.,night);o=vec4(air(c,w),1.);}`;
const GV = `#version 300 es
layout(location=0) in vec2 q;uniform mat4 vp;out vec3 w;void main(){w=vec3(q,0.);gl_Position=vp*vec4(w,1.);}`;
const GF = `#version 300 es
precision highp float;in vec3 w;out vec4 o;${NOISE}${AIR}${SH}uniform sampler2D map,mir;uniform vec4 box;uniform vec2 res;
void main(){vec2 uv=(w.xy-box.xy)/(box.zw-box.xy);vec3 t=texture(map,uv).rgb;if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))t=vec3(0.,0.,w.y<-600.?1.:0.);
vec3 V=normalize(w-eye);float d=length(w-eye);
float st=vn(w.xy*.09);vec3 g=mix(mix(vec3(.34,.345,.33),vec3(.38,.38,.36),st),mix(vec3(.19,.24,.17),vec3(.22,.27,.19),st),t.g);g=mix(g,vec3(.20,.205,.20),t.r);
vec3 land=g*mix(vec3(.36,.42,.45)+vec3(.62,.46,.27)*sunlit(w,vec3(0.,0.,1.)),vec3(.016,.029,.046),night);land+=vec3(1.,.50,.15)*(t.r*t.r*(.05+.16*smoothstep(.55,.9,vn(w.xy*.045)))+.004*(1.-t.g))*night;
float hub=length(w.xy);land+=vec3(1.,.62,.30)*night*exp(-pow(hub/52.,2.))*(.20+.05*st)*(1.-.45*smoothstep(.40,.48,abs(fract(hub/7.)-.5)));
float far=clamp(d/2600.,0.,1.),am=mix(1.,.22,far);vec2 p=w.xy;float tt=time*.55;
vec2 n=vec2(vn(p*.055+vec2(tt*.5,tt*.2))-.5,vn(p*.055+vec2(-tt*.3,tt*.45)+41.)-.5)*.6+vec2(vn(p*.21+vec2(tt*1.1,-tt*.6))-.5,vn(p*.21+vec2(-tt*.8,tt)+17.)-.5)*.45;n*=am*(1.-smoothstep(1200.,3600.,d)*.6);
vec3 N=normalize(vec3(n*.16,1.)),R=reflect(V,N);R.z=abs(R.z);float fr=.03+.97*pow(1.-max(dot(-V,N),0.),5.);
vec2 sc=gl_FragCoord.xy/res;vec3 m=vec3(0.);float ws=0.;for(int i=-3;i<4;i++){float k=1.-abs(float(i))/4.;vec4 s=texture(mir,clamp(sc+vec2(n.x*.022,n.y*.09+float(i)*.011*(.5+am)),.001,.999));m+=mix(sky(R),s.rgb,s.a)*k;ws+=k;}m/=ws;
vec3 deep=mix(vec3(.018,.085,.110),vec3(.003,.013,.026),night),wat=mix(deep,m,clamp(fr*1.15+.04,0.,1.));wat+=mix(vec3(1.,.78,.45)*.7,vec3(0.),night)*pow(max(dot(R,normalize(SUN)),0.),220.);
o=vec4(air(mix(land,wat,smoothstep(.4,.6,t.b)),w),1.);}`;
const PV = `#version 300 es
layout(location=0) in vec4 p;layout(location=1) in vec4 c;uniform mat4 vp;uniform float px,time;uniform vec3 eye;out vec4 col;void main(){gl_Position=vp*vec4(p.xyz,1.);float d=length(p.xyz-eye);gl_PointSize=clamp(p.w*px/d,1.2,p.w>20.?60.:9.);col=c;col.a*=clamp(p.w*px/d,.15,1.);if(c.a>1.5)col.a=pow(max(0.,sin(time*2.6+p.x)),12.);}`;
const PF = `#version 300 es
precision highp float;in vec4 col;out vec4 o;uniform float night;void main(){float d=length(gl_PointCoord-.5)*2.,a=exp(-d*d*4.)*(1.-smoothstep(.8,1.,d));o=vec4(col.rgb*a*col.a*night,0.);}`;
const QV = `#version 300 es
layout(location=0) in vec2 q;out vec2 uv;void main(){uv=q*.5+.5;gl_Position=vec4(q,.99999,1.);}`;
const SF = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform mat4 inv;uniform sampler2D word;uniform vec4 at;${NOISE}${AIR}
void main(){vec4 a=inv*vec4(uv*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-eye),c=sky(d);if(d.z>0.){vec2 p=d.xy/(d.z+.16);float f=smoothstep(.42,.86,fbm(p*1.1+time*.004))*smoothstep(.02,.22,d.z);c=mix(c,mix(vec3(.92,.88,.82),vec3(.012,.022,.036)+vec3(.26,.095,.035)*exp(-d.z*5.)*(.25+.75*smoothstep(.2,-.8,d.x)),night),f*.62);
vec2 g=floor(d.xy/(1.+d.z)*560.);float s=step(.9994,h2(g))*smoothstep(.12,.5,d.z);c+=s*vec3(.20,.24,.22)*night*(1.-f)*h2(g+3.);}{vec2 q=(uv-at.xy)/max(at.zw,vec2(1e-4));float ink=texture(word,vec2(q.x,1.-q.y)).a;if(at.z>0.&&all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.))))c=mix(c,mix(vec3(.008,.040,.030),vec3(.40,.44,.42),night),ink);}o=vec4(c,1.);}`;
const DF = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D a;uniform vec2 px;uniform float cut;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 k=vec2(i&1,i>>1)*2.-1.;c+=min(texture(a,uv+k*px).rgb,vec3(6.));}c*=.25;float l=max(c.r,max(c.g,c.b));o=vec4(c*max(0.,l-cut)/max(l,1e-4),1.);}`;
const UF = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D a;uniform vec2 px;uniform float k;void main(){vec3 c=texture(a,uv).rgb*4.;for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;c+=texture(a,uv+d*px).rgb*2.;c+=texture(a,uv+(i<2?vec2(d.x*2.,0.):vec2(0.,(i==2?-2.:2.)))*px).rgb;}o=vec4(c/16.*k,1.);}`;
const CF = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D a,b;uniform float night;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 c=texture(a,uv).rgb+texture(b,uv).rgb*mix(.10,.85,night);c*=mix(.86,1.25,night);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));float g=dot(c,vec3(.3,.59,.11)),dy=1.-night;c=mix(vec3(g),c,1.+.16*dy);c=mix(c,c*c*(3.-2.*c),.55*dy);c+=(h(gl_FragCoord.xy)-.5)/160.;o=vec4(c,1.);}`;

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[i * 4 + j] += a[k * 4 + j] * b[i * 4 + k]; return o; };
const look = (e, t, u) => { const f = norm([e[0] - t[0], e[1] - t[1], e[2] - t[2]]), r = norm(cross(u, f)), v = cross(f, r); return new Float32Array([r[0], v[0], f[0], 0, r[1], v[1], f[1], 0, r[2], v[2], f[2], 0, -dot(r, e), -dot(v, e), -dot(f, e), 1]); };
const persp = (fov, asp, n, f, sx, sy) => { const g = 1 / Math.tan(fov / 2); return new Float32Array([g / asp, 0, 0, 0, 0, g, 0, 0, sx, -sy, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
const invert = (m) => { const a = Array.from({ length: 4 }, (_, r) => [...Array.from({ length: 4 }, (_, c) => m[c * 4 + r]), ...[0, 1, 2, 3].map((c) => +(c === r))]); for (let i = 0; i < 4; i++) { let p = i; for (let r = i; r < 4; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r; [a[i], a[p]] = [a[p], a[i]]; const d = a[i][i]; a[i] = a[i].map((v) => v / d); for (let r = 0; r < 4; r++) if (r !== i) { const k = a[r][i]; a[r] = a[r].map((v, c) => v - k * a[i][c]); } } const o = new Float32Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c * 4 + r] = a[r][4 + c]; return o; };

export async function read(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(r.status); let buf = await r.arrayBuffer(); const h = new Uint8Array(buf, 0, 2);
  if (h[0] === 0x1f && h[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const a = new Int16Array(buf); let i = 0; const polys = [];
  for (let n = a[i++]; n--;) { const p = { h: a[i++], b: a[i++], r: [] }, c = Array.from({ length: a[i++] }, () => a[i++]); let x = 0, y = 0; for (const k of c) p.r.push(Array.from({ length: k }, () => [x += a[i++], y += a[i++]])); const t = a[i++]; p.t = a.subarray(i, i + t); i += t; polys.push(p); }
  const list = () => Array.from({ length: a[i++] }, () => { let x = 0, y = 0; return Array.from({ length: a[i++] }, () => [x += a[i++], y += a[i++]]); });
  return { polys, roads: [list(), list(), list()], parks: list(), water: list() };
}

// The CN Tower. Heights: glass floor 342 m, EdgeWalk 356 m, SkyPod 447 m, tip 553 m.
function tower(sides) {
  const v = [], tri = (a, b, c, na, nb, nc, m) => v.push(...a, ...na, m, ...b, ...nb, m, ...c, ...nc, m), quad = (a, b, c, d, n, m) => { tri(a, b, c, n, n, n, m); tri(a, c, d, n, n, n, m); };
  const reach = (z) => 8.6 + 5.2 * (1 - z / 335) + 18.6 * Math.pow(1 - z / 335, 2.1), half = (z) => 2.5 + 1.3 * (1 - z / 335), core = (z) => 6.6 + 3.2 * (1 - z / 335), T = Math.PI * 2 / 3, off = Math.PI / 2 + .35;
  const ring = (z) => { const o = [], R = reach(z), t = half(z), c = core(z); for (let k = 0; k < 3; k++) { const a = off + k * T, x = Math.cos(a), y = Math.sin(a), at = (r, s) => [x * r - y * s, y * r + x * s, z]; o.push(at(c * .55, -c * .92), at(c, -t), at(R - .7, -t), at(R, -t + .7), at(R, t - .7), at(R - .7, t), at(c, t), at(c * .55, c * .92)); } return o; };
  const steps = 44; let lo = ring(0); for (let i = 1; i <= steps; i++) { const hi = ring(335 * i / steps), n = lo.length; for (let k = 0; k < n; k++) { const j = (k + 1) % n, a = lo[k], b = lo[j], c = hi[j], d = hi[k], nn = norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]])); quad(a, b, c, d, nn, k % 8 === 7 ? 1 : 0); } lo = hi; }
  // [z, radius, material]: each line joins the one before it
  const lathe = (p, S = sides) => { for (let i = 1; i < p.length; i++) { const [z0, r0] = p[i - 1], [z1, r1, m] = p[i], l = Math.hypot(z1 - z0, r1 - r0) || 1, nr = (z1 - z0) / l, nz = -(r1 - r0) / l; for (let k = 0; k < S; k++) { const a = k / S * 6.28318, b = (k + 1) / S * 6.28318, P = (r, q, z) => [r * Math.cos(q), r * Math.sin(q), z], Nn = (q) => [nr * Math.cos(q), nr * Math.sin(q), nz]; const A = P(r0, a, z0), B = P(r0, b, z0), C = P(r1, b, z1), D = P(r1, a, z1); tri(A, B, C, Nn(a), Nn(b), Nn(b), m); tri(A, C, D, Nn(a), Nn(b), Nn(a), m); } } };
  const bulge = (zc, rc, az, ar, m, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = -Math.PI / 2 - .55 + (Math.PI + .75) * i / n; return [zc + az * Math.sin(t), rc + ar * Math.cos(t), m]; });
  lathe([[331, 8], [334.6, 15.2, 4], ...bulge(337.6, 16.4, 4.4, 5.2, 2), [342.6, 18.6, 4], [345.6, 22.1, 4], [346.6, 22.9, 0], [347.2, 23, 6], [349.6, 23.1, 3], [350.8, 23.1, 2], [354, 23, 3], [355.4, 22.8, 2], [355.6, 22.3, 7], [356, 19.9, 7], [358.4, 19.7, 5], [364.6, 19.2, 2], [365, 18.8, 6], [365.3, 5, 7]]);
  // the EdgeWalk: a rail overhead, the arms that hold it, and people leaning out on their ropes
  lathe([[359.4, 21.6], [359.7, 21.6, 7], [359.7, 21.3, 7], [359.4, 21.3, 7]]);
  const spoke = sides > 40 ? 36 : 18; for (let k = 0; k < spoke; k++) { const a = k / spoke * 6.28318 + .04, x = Math.cos(a), y = Math.sin(a), s = .09, at = (r, t, z) => [x * r - y * t, y * r + x * t, z]; quad(at(19.3, -s, 361.2), at(21.5, -s, 359.6), at(21.5, s, 359.6), at(19.3, s, 361.2), [0, 0, 1], 7); }
  const tube = (p, q, r0, r1, m, S = 8) => { const d = norm([q[0] - p[0], q[1] - p[1], q[2] - p[2]]), u = norm(cross(d, Math.abs(d[2]) > .9 ? [1, 0, 0] : [0, 0, 1])), w = cross(d, u), n = (t) => [0, 1, 2].map((i) => u[i] * Math.cos(t) + w[i] * Math.sin(t)), at = (o, r, t) => n(t).map((v, i) => o[i] + v * r); for (let k = 0; k < S; k++) { const a = k / S * 6.28318, b = (k + 1) / S * 6.28318; tri(at(p, r0, a), at(p, r0, b), at(q, r1, b), n(a), n(b), n(b), m); tri(at(p, r0, a), at(q, r1, b), at(q, r1, a), n(a), n(b), n(a), m); } };
  const ball = (c, r, m) => { for (let i = 0; i < 6; i++) for (let k = 0; k < 8; k++) { const P = (i, k) => { const t = i / 6 * Math.PI, q = k / 8 * 6.28318; return [Math.sin(t) * Math.cos(q), Math.sin(t) * Math.sin(q), Math.cos(t)]; }, [A, B, C, D] = [P(i, k), P(i, k + 1), P(i + 1, k + 1), P(i + 1, k)], w = (n) => n.map((v, j) => c[j] + v * r); tri(w(A), w(B), w(C), A, B, C, m); tri(w(A), w(C), w(D), A, C, D, m); } };
  for (const [deg, lean, up] of [[-2, .66, .35], [5.5, .6, 1], [13, .68, .1], [21, .04, -1.1]]) {
    const a = deg * Math.PI / 180, x = Math.cos(a), y = Math.sin(a), R = lean > .1 ? 22.2 : 21.2, at = (r, t, z) => [x * (R + r) - y * t, y * (R + r) + x * t, 356 + z], L = (h, t = 0, o = 0) => at(Math.sin(lean) * h + Math.cos(lean) * o, t, Math.cos(lean) * h - Math.sin(lean) * o); // h up the body, t to the side, o in front
    for (const k of [-1, 1]) { tube(L(.05, .13 * k), L(.88, .1 * k), .075, .105, 8); tube(L(0, .13 * k, .08), L(.1, .13 * k, -.04), .06, .07, 10); tube(L(1.4, .2 * k), L(1.4 + up * .22, .46 * k, .08), .06, .05, 8); tube(L(1.4 + up * .22, .46 * k, .08), L(1.4 + up * .5, .68 * k, .12), .05, .04, 8); ball(L(1.4 + up * .53, .71 * k, .12), .055, 9); }
    tube(L(.84), L(1.12), .16, .15, 8, 10); tube(L(1.12), L(1.45), .15, .2, 8, 10); tube(L(1.45), L(1.53), .2, .07, 8, 10); tube(L(1.5), L(1.6), .055, .055, 9); ball(L(1.7), .115, 9); ball(L(1.725, 0, -.025), .122, 10); tube(L(1.0), L(1.06), .175, .175, 10, 10); tube(L(1.12, 0, -.16), at(21.45 - R, 0, 3.4), .034, .034, 2, 6);
  }
  lathe([[365, 5.7], [443, 5.1, 0], [444.6, 6.2, 4], [446, 7.2, 2], [446.5, 7.3, 6], [449.6, 7.4, 3], [451.6, 7.2, 2], [453.6, 5.2, 2], [454, 3.2, 7]], 24);
  lathe([[454, 3.1], [487, 2.9, 2], [488.4, 2.9, 5], [489, 2.2, 7], [505, 2.1, 2], [506.4, 2.1, 5], [507, 1.5, 7], [524, 1.4, 2], [525.4, 1.4, 5], [526, .9, 7], [543, .8, 2], [550, .7, 5], [553.3, .1, 5]], 12);
  for (const [a, r, w, h] of [[.5, 8.4, 3.2, 8], [2.4, 8.2, 2.6, 6.5], [3.9, 8.6, 3, 7], [5.3, 8, 2.2, 5]]) { const x = Math.cos(a) * r, y = Math.sin(a) * r, c = [[x - w / 2, y - w / 2], [x + w / 2, y - w / 2], [x + w / 2, y + w / 2], [x - w / 2, y + w / 2]], z0 = 365.3, z1 = z0 + h; c.forEach((p, i) => { const q = c[(i + 1) % 4]; quad([...p, z0], [...q, z0], [...q, z1], [...p, z1], norm([q[1] - p[1], p[0] - q[0], 0]), 2); }); quad([...c[0], z1], [...c[1], z1], [...c[2], z1], [...c[3], z1], [0, 0, 1], 7); }
  // the stadium beside it: a white dome in sliding panels
  const dc = [-168, -120], S = 48; for (const [r0, r1, m] of [[106, 100, 0]]) for (let k = 0; k < S; k++) { const a = k / S * 6.28318, b = (k + 1) / S * 6.28318, P = (r, q, z) => [dc[0] + r * Math.cos(q), dc[1] + r * Math.sin(q), z]; quad(P(r0, a, 0), P(r0, b, 0), P(r0, b, 30), P(r0, a, 30), [Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0], m); quad(P(r0, a, 30), P(r0, b, 30), P(r1, b, 32), P(r1, a, 32), [0, 0, 1], 2); for (let i = 0; i < 10; i++) { const t0 = i / 10 * 1.5708, t1 = (i + 1) / 10 * 1.5708, D = (t, q) => { const lift = Math.abs(Math.sin(q + .5) * Math.cos(t)) < .34 ? 2.2 : 0; return [dc[0] + 100 * Math.cos(t) * Math.cos(q), dc[1] + 100 * Math.cos(t) * Math.sin(q), 32 + (54 + lift) * Math.sin(t)]; }, n = (t, q) => norm([Math.cos(t) * Math.cos(q) * .54, Math.cos(t) * Math.sin(q) * .54, Math.sin(t)]); tri(D(t0, a), D(t0, b), D(t1, b), n(t0, a), n(t0, b), n(t1, b), 2); tri(D(t0, a), D(t1, b), D(t1, a), n(t0, a), n(t1, b), n(t1, a), 2); } }
  return v;
}

// lite, for phones: fewer buildings, a smaller reflection, no multisampling.
// word: a name to write across the sky, so the skyline stands in front of it
export function toronto(cv, data, lite = false, word = '') {
  const gl = webgl2(cv, { antialias: false, alpha: false }); if (!gl) throw new Error('no webgl2');
  const hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join('') + gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const P = { b: prog(V, F), zb: prog(V, ZF), zt: prog(TV, ZF), t: prog(TV, TF), g: prog(GV, GF), p: prog(PV, PF), s: prog(QV, SF), d: prog(QV, DF), u: prog(QV, UF), c: prog(QV, CF) };
  // buildings: 20 bytes a corner
  const polys = data.polys.filter((p) => { const [x, y] = p.r[0][0], d = Math.hypot(x, y) / 5; return Math.hypot(x / 5 + 168, y / 5 + 120) > 112 && (!lite || d < 900 || p.h > 150) && Math.hypot(x, y) > 150; });
  let n = 0; for (const p of polys) n += p.t.length + p.r.reduce((s, r) => s + r.length * 6, 0);
  const buf = new ArrayBuffer(n * 16), I = new Int16Array(buf), J = new Int8Array(buf), K = new Uint8Array(buf); let o = 0;
  polys.forEach((p, id) => {
    const seed = (id * 73) % 251, put = (x, y, z, a, b, c, u) => { const s = o * 8, t = o * 16; I[s] = x; I[s + 1] = y; I[s + 2] = z; I[s + 3] = p.h; J[t + 8] = a * 127; J[t + 9] = b * 127; J[t + 10] = c * 127; K[t + 11] = seed; I[s + 6] = u; o++; }, flat = p.r.flat();
    for (const i of p.t) put(flat[i][0], flat[i][1], p.h, 0, 0, 1, 0);
    p.r.forEach((r, k) => { let A = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) A += r[j][0] * r[i][1] - r[i][0] * r[j][1]; const sg = (A > 0) === (k === 0) ? 1 : -1; let u = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[j], b = r[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (b[1] - a[1]) / l * sg, y = -(b[0] - a[0]) / l * sg, u1 = u + Math.max(1, Math.round(l / 5 / 3)); for (const [q, z, w] of [[a, p.b, u], [b, p.b, u1], [b, p.h, u1], [a, p.b, u], [b, p.h, u1], [a, p.h, u]]) put(q[0], q[1], z, x, y, 0, w); u = u1; } });
  });
  const vao = (arr, attrs, stride, use = gl.STATIC_DRAW) => { const a = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, use); attrs.forEach(([k, type, off], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, type, false, stride, off); }); return { a, b, n: arr.byteLength / stride }; };
  const B = vao(buf, [[4, gl.SHORT, 0], [4, gl.BYTE, 8], [2, gl.SHORT, 12]], 16), T = vao(new Float32Array(tower(lite ? 40 : 72)), [[3, gl.FLOAT, 0], [3, gl.FLOAT, 12], [1, gl.FLOAT, 24]], 28);
  // the steel frame of the glass floor, two and a half metres under your eyes
  const PANE = (() => { const v = [], k = Math.cos(.6), m = -Math.sin(.6), bar = (x0, y0, x1, y1) => { const at = (x, y, z) => [14 + x * k - y * m, 6 + x * m + y * k, z], put = (a, b, c, d, n) => { for (const p of [a, b, c, a, c, d]) v.push(...p, ...n, 7); }, t = 328, u = 327.92; put(at(x0, y0, t), at(x1, y0, t), at(x1, y1, t), at(x0, y1, t), [0, 0, 1]); put(at(x0, y0, u), at(x1, y0, u), at(x1, y0, t), at(x0, y0, t), [m, -k, 0]); put(at(x0, y1, u), at(x1, y1, u), at(x1, y1, t), at(x0, y1, t), [-m, k, 0]); put(at(x0, y0, u), at(x0, y1, u), at(x0, y1, t), at(x0, y0, t), [-k, -m, 0]); put(at(x1, y0, u), at(x1, y1, u), at(x1, y1, t), at(x1, y0, t), [k, m, 0]); }; for (let i = -8; i <= 8; i++) { const c = i * 1.7 + .85; bar(c - .04, -14, c + .04, 14); bar(-14, c - .04, 14, c + .04); } return vao(new Float32Array(v), [[3, gl.FLOAT, 0], [3, gl.FLOAT, 12], [1, gl.FLOAT, 24]], 28); })();
  const E = 16000, G = vao(new Float32Array([-E, -E, E, -E, -E, E, E, E]), [[2, gl.FLOAT, 0]], 8), Q = vao(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), [[2, gl.FLOAT, 0]], 8);
  // the ground: roads in red, parks in green, water in blue
  const box = [-3200, -2700, 3200, 3300], S = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), lite ? 2048 : 4096), g2 = Object.assign(document.createElement('canvas'), { width: S, height: S }), g = g2.getContext('2d'), sx = S / (box[2] - box[0]), sy = S / (box[3] - box[1]);
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.setTransform(sx, 0, 0, sy, -box[0] * sx, -box[1] * sy); const fill = (l, c) => { g.fillStyle = c; g.beginPath(); for (const p of l) { p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); } g.fill('evenodd'); }; fill(data.parks, '#0f0'); g.globalCompositeOperation = 'source-over'; for (const w of data.water) fill([w], '#00f');
  g.lineCap = g.lineJoin = 'round'; data.roads.forEach((l, i) => { g.strokeStyle = ['#f00', '#d00', '#900'][i]; g.lineWidth = [19, 13, 8][i]; g.beginPath(); for (const p of l) p.forEach((q, k) => (k ? g.lineTo(...q) : g.moveTo(...q))); g.stroke(); });
  const map = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, map); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, g2); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, lite ? 4 : 8); g2.width = 0;
  // traffic: headlights one way, tail lights the other
  const runs = [...data.roads[0], ...data.roads[1]].map((p) => { const acc = [0]; for (let i = 1; i < p.length; i++) acc.push(acc[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { p, acc, l: acc.at(-1) }; }).filter((r) => r.l > 120 && r.p.some((q) => Math.hypot(...q) < 1900)), cars = []; const all = runs.reduce((s, r) => s + r.l, 0); for (const r of runs) for (let k = Math.round(r.l / all * (lite ? 420 : 1300)); k--;) cars.push({ r, d: Math.random() * r.l, v: (Math.random() < .5 ? -1 : 1) * (9 + Math.random() * 9) });
  const blink = polys.filter((p) => p.h > 900).slice(0, 60).map((p) => [p.r[0][0][0] / 5, p.r[0][0][1] / 5, p.h / 5 + 2]); blink.push([0, 0, 553]);
  const boat = 14, pts = new Float32Array((cars.length + blink.length + boat) * 8), C = vao(pts, [[4, gl.FLOAT, 0], [4, gl.FLOAT, 16]], 32, gl.DYNAMIC_DRAW);
  const traffic = (t, dt) => { let i = 0; for (const c of cars) { c.d = (c.d + c.v * dt + c.r.l) % c.r.l; const { p, acc } = c.r; let k = 1; while (k < acc.length - 1 && acc[k] < c.d) k++; const a = p[k - 1], b = p[k], L = acc[k] - acc[k - 1] || 1, u = (c.d - acc[k - 1]) / L, sd = c.v > 0 ? 3 : -3, nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L; pts.set([a[0] + (b[0] - a[0]) * u + nx * sd, a[1] + (b[1] - a[1]) * u + ny * sd, 1.5, 5, ...(c.v > 0 ? [2.6, 1.9, 1.1, 1] : [2.2, .22, .06, 1])], i); i += 8; } for (const b of blink) { pts.set([...b, 11, 3, .16, .08, 2], i); i += 8; } const by = -900 + 520 * Math.sin(t * .012), bx = 420 + 160 * Math.sin(t * .012 + 1); for (let k = 0; k < boat; k++) { pts.set([bx + (k % 7) * 5.5, by, 3 + (k > 6 ? 3.2 : 0), 6, 2.4, 1.7, .8, 1], i); i += 8; } gl.bindBuffer(gl.ARRAY_BUFFER, C.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pts); };
  // one shadow map for the morning sun, drawn once
  const sun = norm([.62, -.42, .36]), SM = lite ? 2048 : 4096, light = mul(new Float32Array([1 / 1700, 0, 0, 0, 0, 1 / 1100, 0, 0, 0, 0, -1 / 3200, 0, 0, 0, 0, 1]), look([sun[0] * 10, sun[1] * 10, sun[2] * 10], [0, 0, 0], [0, 0, 1])), shade = gl.createTexture();
  { gl.bindTexture(gl.TEXTURE_2D, shade); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM); for (const [k, v] of [['MIN_FILTER', gl.LINEAR], ['MAG_FILTER', gl.LINEAR], ['COMPARE_MODE', gl.COMPARE_REF_TO_TEXTURE], ['WRAP_S', gl.CLAMP_TO_EDGE], ['WRAP_T', gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shade, 0); gl.viewport(0, 0, SM, SM); gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); for (const [p, m] of [[P.zb, B], [P.zt, T]]) { gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.vp, false, light); if (p.u.flip) gl.uniform1f(p.u.flip, 1); gl.bindVertexArray(m.a); gl.drawArrays(gl.TRIANGLES, 0, m.n); } gl.deleteFramebuffer(f); }
  let sign = null, wide = 1; if (word) { const c = Object.assign(document.createElement('canvas'), { width: 2048, height: 512 }), t = c.getContext('2d'); t.font = '600 400px Familjen'; t.letterSpacing = '-20px'; const m = t.measureText(word), k = 2020 / m.width; t.font = `600 ${400 * k}px Familjen`; t.letterSpacing = `${-20 * k}px`; const h = Math.ceil(400 * k * .76); c.height = h; t.font = `600 ${400 * k}px Familjen`; t.letterSpacing = `${-20 * k}px`; t.fillText(word, 4, h - 400 * k * .03); wide = c.width / h; sign = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, sign); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
  let W = 0, H = 0, R = {}; const fmt = hdr ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
  const target = (w, h, depth) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, fmt[0], w, h, 0, fmt[1], fmt[2], null); for (const k of ['MIN_FILTER', 'MAG_FILTER']) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl.LINEAR); for (const k of ['WRAP_S', 'WRAP_T']) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl.CLAMP_TO_EDGE); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); let d = null; if (depth) { d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); } return { t, f, d, w, h }; };
  const free = (r) => { if (!r) return; gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); r.d && gl.deleteRenderbuffer(r.d); };
  const samples = lite ? 2 : 4;
  const size = (k = 1) => {
    const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, lite ? 1.4 : r.width > 1500 ? 1.15 : 1.5) * k, w = Math.max(2, Math.round(r.width * d)), h = Math.max(2, Math.round(r.height * d)); if (w === W && h === H) return; W = cv.width = w; H = cv.height = h;
    for (const x of ['main', 'mir', ...'012345'].map((n) => R[n])) free(x); if (R.ms) { gl.deleteFramebuffer(R.ms.f); gl.deleteRenderbuffer(R.ms.c); gl.deleteRenderbuffer(R.ms.d); }
    R = { main: target(W, H), mir: target(Math.ceil(W * (lite ? .4 : .5)), Math.ceil(H * (lite ? .4 : .5)), true) }; let bw = W, bh = H; for (let i = 0; i < (lite ? 4 : 5); i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); R[i] = target(bw, bh); }
    const f = gl.createFramebuffer(), c = gl.createRenderbuffer(), z = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); const ns = Math.min(samples, gl.getParameter(gl.MAX_SAMPLES), Math.max(0, ...(gl.getInternalformatParameter(gl.RENDERBUFFER, fmt[0], gl.SAMPLES) || [0]))); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ns, fmt[0], W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ns, gl.DEPTH_COMPONENT24, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z); R.ms = { f, c, d: z };
  }; size();
  let was = 0; const tex = (u, t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, i); };
  return {
    size, get aspect() { return W / H; },
    // s: { eye, at, fov, sx, sy, night, time, glow }
    draw(s) {
      const near = Math.max(1, Math.min(12, Math.hypot(s.eye[0], s.eye[1]) * .02)), view = look(s.eye, s.at, s.up || [0, 0, 1]), vp = mul(persp(s.fov, W / H, near, 15000, s.sx || 0, s.sy || 0), view), inv = invert(vp), dt = Math.min(.1, Math.max(0, s.time - was)); was = s.time; traffic(s.time, dt);
      const use = ({ p, u }, m, flip = 1) => { gl.useProgram(p); gl.uniformMatrix4fv(u.vp, false, m); gl.uniform1f(u.night, s.night); gl.uniform1f(u.time, s.time); gl.uniform3fv(u.eye, s.eye); if (u.flip) gl.uniform1f(u.flip, flip); if (u.shade) { gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, shade); gl.uniform1i(u.shade, 5); gl.uniformMatrix4fv(u.sm, false, light); } return u; };
      const solids = (flip) => { use(P.b, vp, flip); gl.bindVertexArray(B.a); gl.drawArrays(gl.TRIANGLES, 0, B.n); const u = use(P.t, vp, flip); gl.uniform1f(u.glow, s.glow ?? 1); gl.bindVertexArray(T.a); gl.drawArrays(gl.TRIANGLES, 0, T.n); };
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
      if (s.eye[2] < 700 && s.at[2] > 5) { gl.bindFramebuffer(gl.FRAMEBUFFER, R.mir.f); gl.viewport(0, 0, R.mir.w, R.mir.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); solids(-1); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, R.ms.f); gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); solids(1);
      let u = use(P.g, vp); tex(u.map, map, 0); tex(u.mir, R.mir.t, 1); gl.uniform4fv(u.box, box); gl.uniform2f(u.res, W, H); gl.bindVertexArray(G.a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.useProgram(P.s.p); gl.uniformMatrix4fv(P.s.u.inv, false, inv); gl.uniform1f(P.s.u.night, s.night); gl.uniform1f(P.s.u.time, s.time); gl.uniform3fv(P.s.u.eye, s.eye); if (sign) { const w = s.word[2], h = w * W / H / wide; tex(P.s.u.word, sign, 0); gl.uniform4f(P.s.u.at, s.word[0], 1 - s.word[1] - h, w, h); } else gl.uniform4f(P.s.u.at, 0, 0, 0, 0); gl.bindVertexArray(Q.a); gl.depthFunc(gl.LEQUAL); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (s.night > .02) { u = use(P.p, vp); gl.uniform1f(u.px, H / Math.tan(s.fov / 2) / 2); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.bindVertexArray(C.a); gl.drawArrays(gl.POINTS, 0, C.n); gl.disable(gl.BLEND); gl.depthMask(true); }
      const on = 1 - Math.hypot(s.eye[0] - 14, s.eye[1] - 6, s.eye[2] - 330.5) / 7; if (on > 0) { use(P.t, vp); gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, Math.min(1, on * 1.6)); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); gl.bindVertexArray(PANE.a); gl.drawArrays(gl.TRIANGLES, 0, PANE.n); gl.disable(gl.BLEND); }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, R.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, R.main.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(Q.a); const L = lite ? 4 : 5; let src = R.main; gl.useProgram(P.d.p); for (let i = 0; i < L; i++) { const d = R[i]; gl.bindFramebuffer(gl.FRAMEBUFFER, d.f); gl.viewport(0, 0, d.w, d.h); tex(P.d.u.a, src.t, 0); gl.uniform2f(P.d.u.px, .5 / d.w, .5 / d.h); gl.uniform1f(P.d.u.cut, i ? 0 : .55); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); src = d; }
      gl.useProgram(P.u.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = L - 2; i >= 0; i--) { const d = R[i], a = R[i + 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, d.f); gl.viewport(0, 0, d.w, d.h); tex(P.u.u.a, a.t, 0); gl.uniform2f(P.u.u.px, 1 / a.w, 1 / a.h); gl.uniform1f(P.u.u.k, .72); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(P.c.p); tex(P.c.u.a, R.main.t, 0); tex(P.c.u.b, R[0].t, 1); gl.uniform1f(P.c.u.night, s.night); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}

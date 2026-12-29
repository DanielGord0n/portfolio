import {VectorTile} from '@mapbox/vector-tile';import Pbf from 'pbf';import earcut from 'earcut';import {readFileSync,writeFileSync} from 'node:fs';
const {WALK}=await import(process.argv[2]) /* js/walk.js from the TellTours site: the walk's route and stops */;
const Z=14,N=2**Z,LON=12.4845,LAT=41.8955,MX=111320*Math.cos(LAT*Math.PI/180),MY=111320;const M=(lon,lat)=>[(lon-LON)*MX,(lat-LAT)*MY];
const LL={'Piazza Navona':[12.47307,41.89921],'Pantheon':[12.47687,41.89861],'Trevi Fountain':[12.48331,41.90093],'Vittoriano':[12.48313,41.89462],'Roman Forum':[12.48532,41.89246],'Colosseum':[12.49223,41.89021]};
// map units -> metres, fitted on the stops
const fit=(k,m)=>{const xs=WALK.stops.map(s=>s[k]),ys=WALK.stops.map(s=>M(...LL[s.name])[m]);const n=xs.length,ax=xs.reduce((a,b)=>a+b)/n,ay=ys.reduce((a,b)=>a+b)/n;const b=xs.reduce((t,x,i)=>t+(x-ax)*(ys[i]-ay),0)/xs.reduce((t,x)=>t+(x-ax)**2,0);return x=>ay+b*(x-ax)};
const fx=fit('x',0),fy=fit('y',1);WALK.stops.forEach(s=>{const a=M(...LL[s.name]);const e=Math.hypot(fx(s.x)-a[0],fy(s.y)-a[1]);if(e>3)console.log('fit',s.name,e)});
const route=WALK.route.slice(1).split('L').map(p=>p.split(' ').map(Number)).map(([x,y])=>[fx(x),fy(y)]);
const seg=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)};
const far=p=>{let d=1e9;for(let i=1;i<route.length;i++)d=Math.min(d,seg(p,route[i-1],route[i]));return d};
const rdp=(p,e)=>{if(p.length<3)return p;const a=p[0],b=p.at(-1),L=Math.hypot(b[0]-a[0],b[1]-a[1]);let m=-1,k=0;for(let i=1;i<p.length-1;i++){const d=L<.01?Math.hypot(p[i][0]-a[0],p[i][1]-a[1]):seg(p[i],a,b);if(d>m){m=d;k=i}}return m<=e?[a,b]:[...rdp(p.slice(0,k+1),e).slice(0,-1),...rdp(p.slice(k),e)]};
// Pantheon straight to the Vittoriano over the real streets, then the walk's own route to the Colosseum
{const nodes=new Map(),key=p=>Math.round(p[0]/3)+','+Math.round(p[1]/3);const link=(a,b)=>{const i=key(a),j=key(b);if(i===j)return;const d=Math.hypot(a[0]-b[0],a[1]-b[1]);for(const [u,v,p] of [[i,j,a],[j,i,b]]){if(!nodes.has(u))nodes.set(u,{p,e:[]});nodes.get(u).e.push([v,d])}};
for(const f of ['8759-6087','8759-6088','8760-6087','8760-6088']){const [x,y]=f.split('-').map(Number),L=new VectorTile(new Pbf(readFileSync(f+'.pbf'))).layers.transportation;for(let i=0;i<L.length;i++){const q=L.feature(i),c=q.properties;if(q.type!==2||!['primary','secondary','tertiary','minor','service','path'].includes(c.class)||c.brunnel==='tunnel')continue;for(const r of q.loadGeometry()){const g=r.map(p=>M((x+p.x/L.extent)/N*360-180,Math.atan(Math.sinh(Math.PI*(1-2*(y+p.y/L.extent)/N)))*180/Math.PI));for(let k=1;k<g.length;k++){const a=g[k-1],b=g[k],n=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/3));for(let m=0;m<n;m++)link([a[0]+(b[0]-a[0])*m/n,a[1]+(b[1]-a[1])*m/n],[a[0]+(b[0]-a[0])*(m+1)/n,a[1]+(b[1]-a[1])*(m+1)/n])}}}}
for(const [k,n] of nodes){const [x,y]=k.split(',').map(Number);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const o=nodes.get((x+i)+','+(y+j));if(o&&o!==n){const d=Math.hypot(o.p[0]-n.p[0],o.p[1]-n.p[1]);if(d<4.5)n.e.push([(x+i)+','+(y+j),d*1.3])}}}
const near=p=>[...nodes].reduce((b,[k,n])=>{const d=Math.hypot(n.p[0]-p[0],n.p[1]-p[1]);return d<b[0]?[d,k]:b},[1e9])[1];const cut=route.findIndex((p,i)=>i>10&&Math.hypot(p[0]-fx(533),p[1]-fy(200))<25&&p[1]<100);
const A=near([-630,385]);let bi=route.reduce((b,p,i)=>{const q=M(12.48255,41.89615);const d=Math.hypot(p[0]-q[0],p[1]-q[1]);return d<b[0]?[d,i]:b},[1e9,0])[1];const B=near(route[bi]);const D=new Map([[A,0]]),P=new Map(),open=new Set([A]);while(open.size){let u=null;for(const k of open)if(u===null||D.get(k)<D.get(u))u=k;open.delete(u);if(u===B)break;for(const [v,d] of nodes.get(u).e){const n=D.get(u)+d;if(n<(D.get(v)??1e9)){D.set(v,n);P.set(v,u);open.add(v)}}}
const path=[];for(let k=B;k;k=P.get(k))path.unshift(nodes.get(k).p);console.log('Pantheon to Vittoriano',D.get(B),path.length);route.splice(0,bi,...rdp(path,2.5))}
const area=r=>{let a=0;for(let i=0,j=r.length-1;i<r.length;j=i++)a+=r[j][0]*r[i][1]-r[i][0]*r[j][1];return a/2};
const inR=(p,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>p[1])!==(r[j][1]>p[1])&&p[0]<(r[j][0]-r[i][0])*(p[1]-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c;return c};
const polys=[],streets=[[],[],[]],parks=[],water=[],R=460;
for(const f of ['8759-6087','8759-6088','8760-6087','8760-6088']){const [x,y]=f.split('-').map(Number),t=new VectorTile(new Pbf(readFileSync(f+'.pbf')));
 const each=(n,fn)=>{const L=t.layers[n];for(let i=0;i<(L?.length||0);i++){const q=L.feature(i);fn(q.properties,q.loadGeometry().map(r=>r.map(p=>M((x+p.x/L.extent)/N*360-180,Math.atan(Math.sinh(Math.PI*(1-2*(y+p.y/L.extent)/N)))*180/Math.PI))),q.type)}};
 each('building',(p,g)=>{if(p.hide_3d)return;let cur=null;const sgn=Math.sign(area(g[0]));for(const r of g){const s=rdp(r,.35);if(s.length<4)continue;s.pop();if(Math.sign(area(r))===sgn){cur={h:p.render_height??8,b:Math.max(0,p.render_min_height||0),r:[s]};polys.push(cur)}else cur?.r.push(s)}});
 each('transportation',(p,g,k)=>{if(k!==2)return;const c=p.class,b=['primary','secondary','tertiary','trunk'].includes(c)?0:c==='minor'||c==='service'?1:c==='path'?2:-1;if(b<0||p.brunnel==='tunnel')return;for(const r of g)if(r.some(q=>far(q)<R+120))streets[b].push(rdp(r,.8))});
 each('park',(p,g,k)=>{if(k===3)for(const r of g)if(r.some(q=>far(q)<R+200))parks.push(rdp(r,2))});each('landcover',(p,g,k)=>{if(k===3&&['grass','wood'].includes(p.class))for(const r of g)if(r.some(q=>far(q)<R+120))parks.push(rdp(r,1.5))});
}
let keep=polys.filter(p=>{const a=Math.abs(area(p.r[0]));if(a<14||p.h<2.5)return false;const c=p.r[0];const d=Math.min(...c.map(far));return d<R&&(a>60||d<220)});
const mark={Pantheon:38,Vittoriano:85,Colosseum:110};
for(const p of keep){const c=p.r[0].reduce((a,b)=>[a[0]+b[0],a[1]+b[1]]).map(v=>v/p.r[0].length);p.m=0;Object.entries(mark).forEach(([n,r],i)=>{const q=M(...LL[n]);if(Math.hypot(c[0]-q[0],c[1]-q[1])<r)p.m=i+1});if(!p.m)p.m=0}
// The map gives the Pantheon a flat top. Its dome: stepped rings, then a cap with the open eye, 43 m high (real sizes).
{const top=keep.filter(p=>p.m===1).sort((a,b)=>b.h-a.h)[0],c=top.r[0].reduce((a,b)=>[a[0]+b[0],a[1]+b[1]]).map(v=>v/top.r[0].length),R0=Math.max(...top.r[0].map(p=>Math.hypot(p[0]-c[0],p[1]-c[1])));console.log('dome',c,R0,top.h);
keep=keep.filter(p=>!(p.m===1&&p.h>33));const ring=(r,n=56)=>Array.from({length:n},(_,i)=>[c[0]+r*Math.cos(i/n*6.28319),c[1]+r*Math.sin(i/n*6.28319)]);keep.push({h:31,b:0,m:1,r:[ring(R0)]});
const S=18;for(let i=0;i<S;i++){const h=31+12.3*(i+1)/S,f=i/S,r=(R0-2.5)*Math.sqrt(Math.max(0,1-Math.pow(f*.985,2)));keep.push({h,b:h-12.3/S-.05,m:1,r:[ring(Math.max(5.5,r)),ring(4.5).reverse()]})}}
console.log('all',polys.length,'keep',keep.length,'pts',keep.reduce((s,p)=>s+p.r.reduce((a,r)=>a+r.length,0),0));
const w=[];let tris=0;w.push(keep.length);const q=v=>Math.round(v*10);
for(const p of keep){const flat=[],holes=[];for(const r of p.r){if(flat.length)holes.push(flat.length/2);r.forEach(a=>flat.push(...a))}const ix=earcut(flat,holes);tris+=ix.length/3;w.push(q(p.h),q(p.b),p.m,p.r.length,...p.r.map(r=>r.length),...flat.map(q),ix.length,...ix)}
const lines=l=>{w.push(l.length);for(const r of l)w.push(r.length,...r.flat().map(q))};streets.forEach(lines);lines(parks);lines([rdp(route,1)]);
if(w.some(v=>v>32767||v<-32768))console.log('RANGE',Math.max(...w),Math.min(...w));
writeFileSync('rome.bin',Buffer.from(Int16Array.from(w,v=>Math.max(-32768,Math.min(32767,v))).buffer));console.log('roof tris',tris,'KB',w.length*2/1024,'streets',streets.map(s=>s.length),'parks',parks.length);
let L=0,acc=[0];for(let i=1;i<route.length;i++)acc.push(L+=Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]));console.log(route.map(p=>p.map(Math.round).join()).join(' '));console.log('len',L);for(const k of ['Pantheon','Vittoriano','Colosseum']){const c=M(...LL[k]);let b=[1e9];route.forEach((p,i)=>{const d=Math.hypot(p[0]-c[0],p[1]-c[1]);if(d<b[0])b=[d,acc[i]/L]});console.log(k,b)}for(const s of WALK.stops)console.log(s.name,s.at,M(...LL[s.name]).map(v=>v.toFixed(0)).join());
for(const n of Object.keys(mark))console.log(n,keep.filter(p=>p.m===Object.keys(mark).indexOf(n)+1).length);

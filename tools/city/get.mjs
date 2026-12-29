import {VectorTile} from '@mapbox/vector-tile';import Pbf from 'pbf';import {writeFileSync,existsSync,readFileSync} from 'node:fs';
const Z=14,N=2**Z,tx=l=>Math.floor((l+180)/360*N),ty=l=>Math.floor((1-Math.log(Math.tan(l*Math.PI/180)+1/Math.cos(l*Math.PI/180))/Math.PI)/2*N);
const m=await(await fetch('https://tiles.openfreemap.org/planet')).json();const T=m.tiles[0];console.log(T);
const b={w:12.4725,e:12.4985,s:41.886,n:41.9045};const out=[];
for(let x=tx(b.w);x<=tx(b.e);x++)for(let y=ty(b.n);y<=ty(b.s);y++){const f=`${x}-${y}.pbf`;if(!existsSync(f)){const r=await fetch(T.replace('{z}',Z).replace('{x}',x).replace('{y}',y));console.log(f,r.status);writeFileSync(f,Buffer.from(await r.arrayBuffer()))}
const t=new VectorTile(new Pbf(readFileSync(f)));console.log(f,Object.keys(t.layers).map(k=>k+':'+t.layers[k].length).join(' '));const L=t.layers.building;for(let i=0;i<L.length;i++){const q=L.feature(i),e=L.extent;const g=q.loadGeometry().map(r=>r.map(p=>{const lon=(x+p.x/e)/N*360-180,lat=Math.atan(Math.sinh(Math.PI*(1-2*(y+p.y/e)/N)))*180/Math.PI;return[lon,lat]}));out.push({p:q.properties,g})}}
writeFileSync('b.json',JSON.stringify(out));console.log(out.length,out.slice(0,3).map(o=>JSON.stringify(o.p)));const h={};out.forEach(o=>{const k=Math.round((o.p.render_height||0)/5)*5;h[k]=(h[k]||0)+1});console.log(h);
const near=(lat,lon,r)=>out.filter(o=>o.g[0].some(p=>Math.hypot((p[0]-lon)*83000,(p[1]-lat)*111320)<r)).map(o=>[JSON.stringify(o.p),o.g.length,o.g.map(r=>r.length).join('/')].join(' '));
for(const [n,a,o,r] of [['colo',41.89021,12.49223,95],['pan',41.89861,12.47687,30],['trevi',41.90093,12.48331,30],['vit',41.89462,12.48313,60]])console.log(n,near(a,o,r).slice(0,14));

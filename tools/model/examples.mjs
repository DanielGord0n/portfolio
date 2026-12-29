import {load,odds,TEAMS} from '../../site/js/decide.js';import {readFileSync,writeFileSync} from 'fs';
import {gunzipSync} from 'node:zlib';const b=gunzipSync(readFileSync(new URL('../../site/media/minilm-1.bin.gz',import.meta.url)));const d=await load(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));
const EX=['You charged me twice this month','I paid, but now I can’t log in','Can we try it with 50 people?','Is my interview still on Friday?','Do you have pizza?'];
const r=(a)=>a.map(v=>+v.toFixed(3));
const out=EX.map(t=>{const w=t.split(' ');return [t,w.map((_,i)=>{const p=w.slice(0,i+1);return [r(d(p.join(' '))),p.length>1?p.map((_,j)=>r(d(p.filter((_,k)=>k!==j).join(' ')))):[]]})]});
for(const [t,s] of out){console.log(t);s.forEach(([n],i)=>console.log('   ',t.split(' ').slice(0,i+1).join(' '),odds(n).map((v,k)=>[...TEAMS,'none'][k]+' '+v.toFixed(2)).join('  ')))}
writeFileSync('examples.json',JSON.stringify(out)); // goes into MAIL in site/js/sort.js

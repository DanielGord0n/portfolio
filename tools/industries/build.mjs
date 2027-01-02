// Places each industry in the model's space from example questions, tries it on questions it hasn't seen, and writes site/js/industries.js.
// Run: node tools/industries/build.mjs
import { readFileSync, writeFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { load } from '../../site/js/decide.js'; import { judge } from '../../site/js/judge.js';
const at = (p) => new URL(p, import.meta.url), raw = readFileSync(at('../../site/media/minilm-1.bin.gz')), un = raw[0] === 0x1f ? gunzipSync(raw) : raw;
const model = await load(un.buffer.slice(un.byteOffset, un.byteOffset + un.byteLength));
const names = [], rows = []; for (const l of readFileSync(at('examples.txt'), 'utf8').split('\n')) { if (!l) continue; if (l[0] === '#') names.push(l.slice(2)); else rows.push([names.length - 1, model.embed(l)]); }
const V = Buffer.from(Int8Array.from(rows.flatMap(([, e]) => { const top = Math.max(...e.map(Math.abs)); return [...e].map((x) => Math.round(x / top * 127)); })).buffer).toString('base64'), data = { names, of: rows.map(([n]) => n), V };
const j = judge(data), tests = readFileSync(at('test.txt'), 'utf8').split('\n').filter((l) => l && l[0] !== '#').map((l) => l.split('\t'));
const out = tests.map(([want, q]) => { const r = j(model.embed(q)); return { want, q, got: r.sure ? names[r.best] : '-', p: r.odds.map((x) => Math.round(x * 100)), o: r.odds.map((x) => +x.toFixed(4)), name: names[r.best] }; });
for (const o of out) console.log(o.got === o.want ? ' ' : 'X', o.want.padEnd(18), o.got.padEnd(18), o.p.join(' ').padEnd(24), o.q);
const real = out.filter((o) => o.want !== '-'), none = out.filter((o) => o.want === '-'), sent = out.filter((o) => o.got !== '-'); console.log({ real: real.length, right: real.filter((o) => o.got === o.want).length, unsure: real.filter((o) => o.got === '-').length, none: none.length, heldBack: none.filter((o) => o.got === '-').length, sent: sent.length });
if (process.argv.includes('--write')) { const say = '// Written by tools/industries/build.mjs.'; writeFileSync(at('../../site/js/industries.js'), `${say} The example questions of each industry, as the model sees them.\nexport const KNOWN = ${JSON.stringify(data)};\n`);
  writeFileSync(at('../../site/js/tested.js'), `${say} Every test question, the right answer (-1: none of them), and the six scores the model gave.\nexport const NAMES = ${JSON.stringify(names)};\nexport const TESTED = ${JSON.stringify(out.map(({ want, q, o }) => [q, names.indexOf(want), o]))};\n`); }

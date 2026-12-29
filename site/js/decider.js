// Runs the model away from the page, so typing never waits for it.
import { load } from './decide.js?v=13';
let decide = null, latest = 0;
(async () => {
  try {
    const r = await fetch('/media/minilm-1.bin.gz'); if (!r.ok) throw new Error(r.status); const total = 10839840, parts = []; let got = 0;
    for (const s = r.body.getReader(); ;) { const { done, value } = await s.read(); if (done) break; parts.push(value); got += value.length; postMessage(['load', Math.min(.99, got / total)]); }
    let b = new Blob(parts); const h = new Uint8Array(await b.slice(0, 2).arrayBuffer()); if (h[0] === 0x1f && h[1] === 0x8b) b = new Blob([await new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()]);
    decide = await load(await b.arrayBuffer()); postMessage(['ready']);
  } catch { postMessage(['fail']); }
})();
const rest = () => new Promise((r) => setTimeout(r));
onmessage = async ({ data: [id, words] }) => { // the answer first, then what each word did, unless a newer message has come in
  latest = id; if (!decide) return; await rest(); if (id !== latest) return; const near = decide(words.join(' ')); postMessage(['answer', id, near, []]); const without = []; if (words.length > 1) for (let i = 0; i < words.length; i++) { await rest(); if (id !== latest) return; without.push(decide(words.filter((_, k) => k !== i).join(' '))); } postMessage(['answer', id, near, without]);
};

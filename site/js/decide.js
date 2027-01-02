// A small language model that runs in the visitor's browser: all-MiniLM-L6-v2 (Apache 2.0), packed to 4 bits a weight by tools/model.
// It reads a message, places it near the example phrases of each team, and turns the distances into probabilities.
const KERNEL = 'AGFzbQEAAAABCwFgB39/f39/f38AAwIBAAUFAQEBgBAHCwIBbQIAA211bAAACpgCAZUCAgV/BHsDQCAEIQcgAiEIIAMhCwNAIAAhCSAAIAVBAnRqIQr9DAAAAAAAAAAAAAAAAAAAAAAhDCAMIQ0gDCEOIAwhDwNAIAwgCf0ABAAgCP0ABAD95gH95AEhDCANIAn9AAQQIAj9AAQQ/eYB/eQBIQ0gDiAJ/QAEICAI/QAEIP3mAf3kASEOIA8gCf0ABDAgCP0ABDD95gH95AEhDyAIQcAAaiEIIAlBwABqIgkgCkkNAAsgDCAN/eQBIA4gD/3kAf3kASEMIAYgCyoCACAM/R8AIAz9HwGSIAz9HwIgDP0fA5KSkjgCACAGQQRqIQYgC0EEaiELIAdBAWsiBw0ACyAAIAVBAnRqIQAgAUEBayIBDQALCw=='; // tools/model/kernel.wat
export const TEAMS = ['IT', 'Billing', 'Sales', 'Hiring'], SHARP = 30, NONE = .27; // how fast distance turns into certainty, and how close "none of these" always sits
export const odds = (near) => { const z = [...near, NONE].map((v) => Math.exp(v * SHARP)), t = z.reduce((a, b) => a + b); return z.map((v) => v / t); };
const D = 384, F = 1536, HEADS = 12, HD = D / HEADS, LAYERS = 6;
export async function load(buf) {
  const V = new DataView(buf), n = V.getUint32(0, true), P = V.getUint32(4, true); let o = 16;
  const f32 = (k) => { const a = new Float32Array(buf.slice(o, o + k * 4)); o += k * 4; return a; };
  const teams = f32(TEAMS.length * D), pos = f32(P * D), ln0 = [f32(D), f32(D)], lay = Array.from({ length: LAYERS }, () => ({ q: f32(D), k: f32(D), v: f32(D), o: f32(D), l1: [f32(D), f32(D)], a: f32(F), b: f32(D), l2: [f32(D), f32(D)] })), es = f32(n);
  const { exports: { m, mul } } = (await WebAssembly.instantiate(Uint8Array.from(atob(KERNEL), (c) => c.charCodeAt(0)))).instance, shape = [[D, D], [D, D], [D, D], [D, D], [F, D], [D, F]], per = shape.reduce((s, [a, b]) => s + a * b, 0) * 4, work = 16 + P * (D * 8 + F * 2) * 4;
  m.grow(Math.ceil((per * LAYERS + work + 65536) / 65536)); const M = new Float32Array(m.buffer), half = (h) => { const e = h >> 10 & 31, f = h & 1023; return (h >> 15 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + f / 1024) : 2 ** -14 * f / 1024); };
  let at = 16, W = []; for (let l = 0; l < LAYERS; l++) W.push(shape.map(([r, c]) => { const N = r * c, S = N / 32, sc = new Float32Array(S); for (let i = 0; i < S; i++) sc[i] = half(V.getUint16(o + i * 2, true)); o += S * 2; const q = new Uint8Array(buf, o, N / 2), w = at; o += N / 2; for (let i = 0; i < N; i += 2) { const b = q[i >> 1], s = sc[i >> 5]; M[at + i] = ((b & 15) - 8) * s; M[at + i + 1] = ((b >> 4) - 8) * s; } at += N; return w; }));
  const emb = new Uint8Array(buf, o, n * D / 2); o += n * D / 2; const id = new Map(new TextDecoder().decode(new Uint8Array(buf, o)).split('\n').map((w, i) => [w, i]));
  const X = at, Q = X + P * D, K = Q + P * D, Vv = K + P * D, A = Vv + P * D, O = A + P * D, H = O + P * D, B = H + P * F, bias = (a) => { M.set(a, B); return B * 4; };
  const run = (x, k, w, b, r, c, y) => mul(x * 4, k, w * 4, bias(b), r, c, y * 4);
  const norm = (p, k, [g, b]) => { for (let i = 0; i < k; i++, p += D) { let u = 0, s = 0; for (let j = 0; j < D; j++) u += M[p + j]; u /= D; for (let j = 0; j < D; j++) s += (M[p + j] - u) ** 2; s = 1 / Math.sqrt(s / D + 1e-12); for (let j = 0; j < D; j++) M[p + j] = (M[p + j] - u) * s * g[j] + b[j]; } };
  const gelu = (x) => { const a = Math.abs(x) * Math.SQRT1_2, t = 1 / (1 + .3275911 * a), e = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-a * a); return x * .5 * (1 + (x < 0 ? -e : e)); };
  const words = (s) => { const out = [id.get('[CLS]')]; for (const w of s.toLowerCase().normalize('NFD').replace(/\p{Mn}/gu, '').replace(/[‘’]/g, "'").match(/[a-z0-9]+|[^\sa-z0-9]/g) || []) { const part = []; let i = 0; while (i < w.length) { let j = w.length, t; while (j > i && (t = id.get((i ? '##' : '') + w.slice(i, j))) === undefined) j--; if (j === i) { part.length = 0; part.push(id.get('[UNK]')); break; } part.push(t); i = j; } out.push(...part); } return [...out.slice(0, P - 1), id.get('[SEP]')]; };
  // A message as a direction in 384 dimensions: messages that mean similar things point the same way
  const embed = (text) => {
    const t = words(text), k = t.length; t.forEach((w, i) => { const s = es[w], e = w * D / 2; for (let j = 0; j < D; j += 2) { const b = emb[e + (j >> 1)]; M[X + i * D + j] = ((b & 15) - 8) * s + pos[i * D + j]; M[X + i * D + j + 1] = ((b >> 4) - 8) * s + pos[i * D + j + 1]; } }); norm(X, k, ln0);
    for (let l = 0; l < LAYERS; l++) { const w = W[l], y = lay[l]; run(X, k, w[0], y.q, D, D, Q); run(X, k, w[1], y.k, D, D, K); run(X, k, w[2], y.v, D, D, Vv); M.fill(0, A, A + k * D); const a = new Float32Array(k);
      for (let h = 0; h < HEADS; h++) for (let i = 0; i < k; i++) { let top = -1e9; for (let j = 0; j < k; j++) { let s = 0; const q = Q + i * D + h * HD, r = K + j * D + h * HD; for (let c = 0; c < HD; c++) s += M[q + c] * M[r + c]; a[j] = s / Math.sqrt(HD); if (a[j] > top) top = a[j]; } let z = 0; for (let j = 0; j < k; j++) z += a[j] = Math.exp(a[j] - top); for (let j = 0; j < k; j++) { const s = a[j] / z, r = Vv + j * D + h * HD, y2 = A + i * D + h * HD; for (let c = 0; c < HD; c++) M[y2 + c] += s * M[r + c]; } }
      run(A, k, w[3], y.o, D, D, O); for (let i = 0; i < k * D; i++) M[X + i] += M[O + i]; norm(X, k, y.l1); run(X, k, w[4], y.a, F, D, H); for (let i = 0; i < k * F; i++) M[H + i] = gelu(M[H + i]); run(H, k, w[5], y.b, D, F, O); for (let i = 0; i < k * D; i++) M[X + i] += M[O + i]; norm(X, k, y.l2); }
    const e = new Float32Array(D); for (let i = 0; i < k; i++) for (let j = 0; j < D; j++) e[j] += M[X + i * D + j]; const len = Math.hypot(...e); return e.map((v) => v / len);
  };
  // How close a message sits to each team, from -1 to 1
  return Object.assign((text) => { const e = embed(text); return TEAMS.map((_, r) => { let s = 0; for (let j = 0; j < D; j++) s += e[j] * teams[r * D + j]; return s; }); }, { embed });
}
// Downloads the model. tell(0..1) hears how far along it is.
export async function fetchModel(tell) {
  const r = await fetch('/media/minilm-1.bin.gz'); if (!r.ok) throw new Error(r.status); const total = 10839840, parts = []; let got = 0;
  for (const s = r.body.getReader(); ;) { const { done, value } = await s.read(); if (done) break; parts.push(value); got += value.length; tell(Math.min(.99, got / total)); }
  let b = new Blob(parts); const h = new Uint8Array(await b.slice(0, 2).arrayBuffer()); if (h[0] === 0x1f && h[1] === 0x8b) b = new Blob([await new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()]);
  return load(await b.arrayBuffer());
}

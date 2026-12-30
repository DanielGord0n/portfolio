// How well each person fits a message, and whether the message asks for anything at all. Used by the page and by tools/people.
const D = 384, i8 = (s) => Int8Array.from(atob(s), (c) => c.charCodeAt(0));
export const match = ({ V, S }) => { const v = i8(V); return { score: (e) => Float32Array.from({ length: S.length / 3 }, (_, p) => { const d = [0, 1, 2].map((k) => { const r = p * 3 + k; let s = 0; for (let j = 0; j < D; j++) s += e[j] * v[r * D + j]; return s * S[r]; }), top = Math.max(...d); return .5 * top + (d[0] + d[1] + d[2]) / 6; }) }; };
export const asks = ({ W, w, b }, e) => { const v = i8(W); let s = 0; for (let j = 0; j < D; j++) s += e[j] * v[j]; return s * w + b > 0; };

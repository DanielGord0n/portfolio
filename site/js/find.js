// Finds the note that best answers a question. Below SURE, nothing fits and the page says so instead of guessing.
import { NOTES } from './notes.js?v=29';
import { OF, ROWS } from './rows.js?v=29';
const D = 384, v = Int8Array.from(atob(ROWS), (c) => c.charCodeAt(0)), len = OF.map((_, r) => { let s = 0; for (let j = 0; j < D; j++) s += v[r * D + j] ** 2; return Math.sqrt(s); });
export const SURE = .55;
export const find = (e) => { const best = Array(Math.max(...OF) + 1).fill(-1); OF.forEach((n, r) => { let s = 0; for (let j = 0; j < D; j++) s += e[j] * v[r * D + j]; best[n] = Math.max(best[n], s / len[r]); }); const order = best.map((s, i) => [i, s]).sort((a, b) => b[1] - a[1]); return { note: order[0][1] >= SURE ? NOTES[order[0][0]]?.id ?? null : null, score: order[0][1] }; };

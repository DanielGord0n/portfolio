// Works out when each word and each sound falls in a WAV that was made just now, so the mouth can follow it.
const SOUNDS = [['tion', 'CA'], ['igh', 'AI'], ['ough', 'O'], ['th', 'D'], ['sh', 'C'], ['ch', 'C'], ['ph', 'F'], ['wh', 'U'], ['ck', 'K'], ['ng', 'K'], ['qu', 'KU'], ['oo', 'U'], ['ou', 'AU'], ['ow', 'OU'], ['ee', 'I'], ['ea', 'I'], ['ai', 'EI'], ['ay', 'EI'], ['oa', 'O'], ['oi', 'OI'], ['er', 'ER'], ['ar', 'AR'], ['or', 'OR'], ['a', 'A'], ['e', 'E'], ['i', 'I'], ['o', 'O'], ['u', 'A'], ['y', 'I'], ['p', 'P'], ['b', 'P'], ['m', 'P'], ['f', 'F'], ['v', 'F'], ['t', 'T'], ['d', 'T'], ['n', 'D'], ['l', 'D'], ['k', 'K'], ['g', 'K'], ['c', 'K'], ['x', 'KS'], ['s', 'S'], ['z', 'S'], ['j', 'C'], ['r', 'R'], ['w', 'U'], ['h', 'H']];
/** The sounds in a word, roughly, from its spelling. */
export const sounds = (word) => {
  let w = word.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, ''), out = ''; if (/[bcdfghklmnprstvz]e$/.test(w) && w.length > 3) w = w.slice(0, -1);
  while (w) { const d = /^\d/.test(w); if (d) { out += { 0: 'SIRO', 1: 'UAD', 2: 'TU', 3: 'DRI', 4: 'FOR', 5: 'FAIF', 6: 'SIKS', 7: 'SEFD', 8: 'EIT', 9: 'DAID' }[w[0]]; w = w.slice(1); continue; } const [k, s] = SOUNDS.find(([k]) => w.startsWith(k)) || [w[0], '']; out += s; w = w.slice(k.length); }
  return out.replace(/(.)\1+/g, '$1') || 'A';
};
const LONG = { A: 1.5, E: 1.3, I: 1.3, O: 1.5, U: 1.3, S: 1.1 };
/** Reads 16-bit mono WAV bytes. t: when each word starts. ev: [time, sound]. loud: 0 to 9, 25 times a second. */
export const timing = (buf, text) => {
  const v = new DataView(buf), id = (i) => String.fromCharCode(...new Uint8Array(buf, i, 4)); let i = 12, rate = 24000, from = 44, n = 0;
  while (i + 8 <= buf.byteLength) { const k = id(i), size = v.getUint32(i + 4, true); if (k === 'fmt ') rate = v.getUint32(i + 12, true); if (k === 'data') { from = i + 8; n = Math.min(size, buf.byteLength - from) >> 1; break; } i += 8 + size + (size & 1); }
  const hop = rate / 100, env = []; for (let a = 0; a < n; a += hop) { let e = 0, c = 0; for (let j = a | 0; j < Math.min(n, a + hop); j++, c++) e += v.getInt16(from + j * 2, true) ** 2; env.push(Math.sqrt(e / (c || 1))); }
  const top = [...env].sort((a, b) => a - b)[Math.floor(env.length * .95)] || 1, voiced = env.map((x, j) => env.slice(Math.max(0, j - 6), j + 7).some((y) => y > top * .06)); // short dips are part of a word
  const at = voiced.flatMap((x, j) => (x ? [j] : [])), words = text.split(' '), parts = words.map(sounds), cost = (s) => [...s].reduce((a, c) => a + (LONG[c] || 1), .25), total = parts.reduce((a, s) => a + cost(s), 0), when = (c) => (at[Math.min(at.length - 1, Math.floor(c / total * at.length))] ?? 0) / 100;
  let c = 0; const t = [], ev = [[0, '_']]; for (const s of parts) { t.push(when(c)); for (const x of s) { ev.push([when(c), x]); c += LONG[x] || 1; } c += .25; }
  voiced.forEach((x, j) => { if (!x && voiced[j - 1]) ev.push([j / 100, '_']); }); ev.sort((a, b) => a[0] - b[0]);
  const loud = []; for (let j = 0; j < env.length; j += 4) loud.push(Math.min(9, Math.round(Math.max(...env.slice(j, j + 4)) / top * 9))); return { t, ev, loud: loud.join(''), end: env.length / 100 };
};
/** With no sound to follow: about 13 sounds a second. */
export const guess = (text) => { let c = .1; const t = [], ev = [[0, '_']]; for (const w of text.split(' ')) { t.push(c); for (const x of sounds(w)) { ev.push([c, x]); c += .075 * (LONG[x] || 1); } c += .03; if (/[.,?!]$/.test(w)) { ev.push([c, '_']); c += .3; } } return { t, ev, loud: '6'.repeat(Math.ceil(c * 25)), end: c }; };

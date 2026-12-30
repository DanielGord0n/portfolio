// Math: slide a copy of the four rows along. In a base sequence, the pairs that match and the pairs that don't always tie. Flip a sign and they stop.
import { SEQUENCES } from './sequences.js?v=32'; import { slide, count } from './slide.js?v=32';
const $ = (q) => document.querySelector(q), el = (t, x = '', c = '') => Object.assign(document.createElement(t), { textContent: x, className: c }), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cv = $('.rows canvas'), grid = $('.grid'), by = $('.by'), verdict = $('.zero .verdict'), back = $('.back'), which = $('.which'), bars = [...document.querySelectorAll('.bars p')]; let seq = 0, rows = [], keys = [], flips = 0, moved = false;
const show = (k = Math.round(s.want)) => {
  k = Math.max(1, k); by.value = k; const n = count(rows, k), top = Math.max(...n, 1), all = count(rows, 1)[0] * 1.12; bars.forEach((p, i) => { p.style.setProperty('--n', n[i] / all); p.lastChild.textContent = n[i]; }); $('.tie').classList.toggle('broken', n[0] !== n[1]);
  let bad = 0; if (flips) for (let j = 1; j < rows[0].length; j++) { const [a, b] = count(rows, j); if (a !== b) bad++; } back.hidden = !flips;
  verdict.textContent = n[0] !== n[1] ? `${n[0]} match and ${n[1]} don’t. ${flips === 1 ? 'One wrong sign' : `${flips} wrong signs`} broke ${bad} of the ${rows[0].length - 1} ties.` : flips ? `Still a tie here, but ${bad} of the other places are broken.` : moved ? `Moved by ${k}: ${n[0]} match, and ${n[1]} don’t. It’s a tie wherever you stop.` : 'Drag the amber copy. Wherever you stop, as many signs match as don’t.'; void top;
};
const s = slide(cv, { onchange: show, onpaint: () => fit?.() });
const name = (r, i) => `Row ${'ABCD'[r]}, place ${i + 1}, ${rows[r][i] > 0 ? 'plus' : 'minus'}`;
const flip = (r, i) => { rows[r][i] *= -1; const b = keys[r][i]; b.ariaLabel = name(r, i); b.classList.toggle('hit'); flips += b.classList.contains('hit') ? 1 : -1; s.paint(); show(); };
let fit = null; fit = () => { const { cell, tall, tops } = s.box; if (!tops.length) return; [...grid.children].forEach((d, k) => { d.style.cssText = `translate:${s.box.left}px;top:${tops[k]}px;height:${tall}px;width:${cell * rows[k].length}px`; }); };
const load = (k) => { seq = k; flips = 0; rows = SEQUENCES[k].rows.map((r) => [...r].map((c) => (c === '+' ? 1 : -1))); by.max = rows[0].length - 1; s.rows(rows); grid.replaceChildren(...rows.map((r) => { const d = el('div'); d.append(...r.map(() => { const b = el('button'); b.type = 'button'; b.tabIndex = -1; return b; })); return d; })); keys = [...grid.children].map((d) => [...d.children]); keys[0][0].tabIndex = 0; rows.forEach((r, y) => r.forEach((_, x) => { keys[y][x].ariaLabel = name(y, x); })); [...which.children].forEach((b, i) => b.setAttribute('aria-pressed', i === k)); fit(); show(); };
const spot = (b) => { const r = keys.findIndex((k) => k.includes(b)); return r < 0 ? null : [r, keys[r].indexOf(b)]; };
grid.addEventListener('keydown', (e) => { const step = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key], at = spot(e.target); if (!step || !at) return; e.preventDefault(); const b = keys[at[0] + step[0]]?.[at[1] + step[1]]; if (b) { e.target.tabIndex = -1; b.tabIndex = 0; b.focus(); } });
/* Drag anywhere on the rows to slide the copy. A press that doesn't move flips the sign under it. */
let from = null; const stage = $('.rows');
stage.addEventListener('pointerdown', (e) => { from = { x: e.clientX, at: s.want, moved: false }; });
stage.addEventListener('pointermove', (e) => { if (!from) return; const d = e.clientX - from.x; if (!from.moved && Math.abs(d) < 6) return; if (!from.moved) { from.moved = true; moved = true; stage.setPointerCapture(e.pointerId); } s.to(Math.max(1, from.at + d / s.box.cell), true); });
for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, () => { if (from?.moved) { s.to(Math.max(1, Math.round(s.at))); grid.classList.add('held'); setTimeout(() => grid.classList.remove('held'), 50); } from = null; });
grid.addEventListener('click', (e) => { if (grid.classList.contains('held')) return; const at = spot(e.target); if (at) flip(...at); });
by.addEventListener('input', () => { moved = true; s.to(+by.value); }); back.addEventListener('click', () => { load(seq); keys[0][0].focus({ preventScroll: true }); });
SEQUENCES.forEach((q, i) => { const b = el('button', q.name); b.type = 'button'; b.addEventListener('click', () => load(i)); which.append(b); }); load(0); s.to(1, true); new ResizeObserver(() => { s.paint(); fit(); }).observe(cv); document.body.classList.add('ready');
if (still) s.to(7, true); else setTimeout(() => { if (!moved) s.to(7); }, 900); // it starts lined up and slides out, so you can see what the amber rows are

/* The three sequences further down, drawn as signs */
document.querySelectorAll('pre[aria-label^="BS"]').forEach((pre) => { const f = el('div', '', 'signs rowsigns'); f.setAttribute('aria-hidden', 'true'); for (const line of pre.textContent.trim().split('\n')) { const d = el('div'); f.style.setProperty('--n', Math.max(f.style.getPropertyValue('--n'), line.slice(2).trim().length)); d.append(...[...line.slice(2).trim()].map((c) => el('i', '', c === '+' ? '' : 'm'))); f.append(d); } pre.closest('details').before(f); });

/* Copy the rows, or the program that checks them */
document.querySelectorAll('.copy').forEach((b) => { if (!navigator.clipboard) return; b.hidden = false; b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(b.parentElement.querySelector('pre').textContent); b.textContent = 'Copied'; } catch { b.textContent = 'Couldn’t copy'; } setTimeout(() => { b.textContent = 'Copy'; }, 1800); }); });

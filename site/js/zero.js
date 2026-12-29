// Math: the record sequences as four rows of signs you can flip. The sheet above shows the total at every shift: flat for a base sequence, waves for anything else.
import { SEQUENCES } from './sequences.js?v=14';
const $ = (q) => document.querySelector(q), el = (t, x = '', c = '') => Object.assign(document.createElement(t), { textContent: x, className: c }), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const grid = $('.grid'), cv = $('.sheet canvas'), g = cv.getContext('2d'), back = $('.back'), verdict = $('.zero .verdict'), which = $('.which'); let seq = 0, rows = [], keys = [], flips = 0, mixed = false;
export const totals = (r) => Array.from({ length: r[0].length - 1 }, (_, k) => r.reduce((t, x) => { for (let i = 0; i + k + 1 < x.length; i++) t += x[i] * x[i + k + 1]; return t; }, 0));

/* The sheet: the newest line is in front, and every older one has moved back a step */
const DEEP = 34, EVERY = 2; let want = [], now = [], speed = [], past = [], n = 0, scale = 8, raf = 0, last = 0, lit = -1, col = {};
const paint = () => {
  const W = cv.clientWidth, H = cv.clientHeight, d = Math.min(devicePixelRatio, 2); if (!W) return; if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.lineJoin = 'round';
  const off = want.some((v) => v), m = now.length, front = H * .70, far = H * .20, high = H * .27;
  for (let k = DEEP - 1; k >= 0; k--) { // back to front, each line hiding what's behind it
    const z = k / (DEEP - 1), p = 1 / (1 + z * 1.5), y = far + (front - far) * (p - .4) / .6, wide = W * (.5 + .5 * p), x0 = (W - wide) / 2, line = k ? past[k - 1] ?? now : now, at = (i) => [x0 + wide * (i + .5) / m, y - line[i] / scale * high * p];
    g.beginPath(); let [px, py] = at(0); g.moveTo(x0, y); g.lineTo(px, py); for (let i = 1; i < m; i++) { const [x, q] = at(i), c = (px + x) / 2; g.bezierCurveTo(c, py, c, q, x, q); px = x; py = q; } g.lineTo(x0 + wide, y);
    const size = Math.max(...line.map(Math.abs)), hot = Math.min(1, size / 2), a = (1 - z * .86); g.save(); g.lineTo(x0 + wide, H); g.lineTo(x0, H); g.closePath(); g.fillStyle = col.bg; g.fill(); g.restore();
    g.beginPath(); [px, py] = at(0); g.moveTo(x0, y); g.lineTo(px, py); for (let i = 1; i < m; i++) { const [x, q] = at(i), c = (px + x) / 2; g.bezierCurveTo(c, py, c, q, x, q); px = x; py = q; } g.lineTo(x0 + wide, y);
    g.globalAlpha = a; g.strokeStyle = hot > .5 ? col.live : col.calm; g.lineWidth = k ? 1.3 * p + .3 : 3; g.stroke(); g.globalAlpha = 1;
  }
  if (off) { g.fillStyle = col.live; const s = Math.max(1.8, Math.min(4, W / 330)); now.forEach((v, i) => { g.beginPath(); g.arc(W * (i + .5) / m, front - v / scale * high, s, 0, 7); g.fill(); }); }
};
const tick = (t) => {
  const dt = Math.min(.034, (t - last) / 1000 || .016); last = t; let moving = 0; const top = Math.max(8, ...want.map(Math.abs)); scale += (top - scale) * Math.min(1, dt * 5);
  now.forEach((v, i) => { speed[i] += ((want[i] - v) * 190 - speed[i] * 13) * dt; now[i] = v + speed[i] * dt; moving = Math.max(moving, Math.abs(want[i] - now[i]) + Math.abs(speed[i]) * .05); });
  if (moving < .02) { now = [...want]; speed.fill(0); } if (++n % EVERY === 0) { past.unshift([...now]); past.length = Math.min(past.length, DEEP); } paint();
  const same = moving < .02 && past.length === DEEP && past.every((r) => r.every((v, i) => v === want[i])); raf = same ? 0 : requestAnimationFrame(tick);
};
const wake = () => { if (still) { now = [...want]; past = Array.from({ length: DEEP }, () => [...want]); scale = Math.max(8, ...want.map(Math.abs)); return paint(); } if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };

/* The signs */
const name = (r, i) => `Row ${'ABCD'[r]}, place ${i + 1}, ${rows[r][i] > 0 ? 'plus' : 'minus'}`;
const check = () => {
  want = totals(rows); const bad = want.filter((v) => v).length, of = want.length; back.hidden = !flips && !mixed;
  verdict.textContent = !bad ? (flips || mixed ? `Every total is zero again.` : `Every total is zero. This is ${SEQUENCES[seq].name}.`) : mixed && !flips ? `${bad} of ${of} totals are off. Random signs almost never work.` : flips === 1 && !mixed ? `One flipped sign, and ${bad} of ${of} totals are off.` : `${bad} of ${of} totals are off.`; verdict.classList.toggle('off', bad > 0); wake();
};
const put = (r, i, v) => { rows[r][i] = v; const b = keys[r][i]; b.classList.toggle('plus', v > 0); b.ariaLabel = name(r, i); };
const flip = (r, i) => { put(r, i, -rows[r][i]); keys[r][i].classList.toggle('hit'); flips += keys[r][i].classList.contains('hit') ? 1 : -1; check(); };
const load = (k) => {
  hush(); seq = k; flips = 0; mixed = false; rows = SEQUENCES[k].rows.map((s) => [...s].map((c) => (c === '+' ? 1 : -1))); grid.style.setProperty('--n', rows[0].length);
  grid.replaceChildren(...rows.map((r) => { const d = el('div'); d.append(...r.map(() => { const b = el('button'); b.type = 'button'; b.tabIndex = -1; return b; })); return d; })); keys = [...grid.children].map((d) => [...d.children]); keys[0][0].tabIndex = 0; rows.forEach((r, y) => r.forEach((v, x) => put(y, x, v)));
  [...which.children].forEach((b, i) => b.setAttribute('aria-pressed', i === k)); const m = rows[0].length - 1; if (now.length !== m) { now = Array(m).fill(0); speed = Array(m).fill(0); past = Array.from({ length: DEEP }, () => Array(m).fill(0)); } check();
};
const spot = (b) => { const r = keys.findIndex((k) => k.includes(b)); return r < 0 ? null : [r, keys[r].indexOf(b)]; };
grid.addEventListener('click', (e) => { const at = spot(e.target); if (at) flip(...at); });
grid.addEventListener('keydown', (e) => { const step = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key], at = spot(e.target); if (!step || !at) return; e.preventDefault(); const b = keys[at[0] + step[0]]?.[at[1] + step[1]]; if (b) { e.target.tabIndex = -1; b.tabIndex = 0; b.focus(); } });
$('.mix').addEventListener('click', () => { hush(); rows.forEach((r, y) => r.forEach((_, x) => { put(y, x, Math.random() < .5 ? 1 : -1); keys[y][x].classList.remove('hit'); })); flips = 0; mixed = true; check(); });
back.addEventListener('click', () => { load(seq); keys[0][0].focus({ preventScroll: true }); });

/* Hearing it: one note per row, played wherever that row has a plus */
let ctx = null, timers = [], out = null; const hear = $('.hear'), NOTES = [659.26, 493.88, 392, 261.63];
const hush = () => { timers.forEach(clearTimeout); timers = []; out?.disconnect(); out = null; if (lit >= 0) keys.forEach((r) => r[lit]?.classList.remove('now')); lit = -1; hear.textContent = 'Hear it'; };
hear.addEventListener('click', () => {
  if (timers.length) return hush(); ctx ??= new AudioContext(); ctx.resume(); out = ctx.createGain(); out.gain.value = .16; out.connect(ctx.destination); hear.textContent = 'Stop'; const beat = .135, t0 = ctx.currentTime + .08;
  rows[0].forEach((_, i) => { rows.forEach((r, k) => { if (!(r[i] > 0)) return; const o = ctx.createOscillator(), v = ctx.createGain(), t = t0 + i * beat; o.type = 'triangle'; o.frequency.value = NOTES[k]; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(1, t + .008); v.gain.exponentialRampToValueAtTime(.001, t + .32); o.connect(v).connect(out); o.start(t); o.stop(t + .34); }); timers.push(setTimeout(() => { if (lit >= 0) keys.forEach((r) => r[lit]?.classList.remove('now')); lit = i; keys.forEach((r) => r[i]?.classList.add('now')); }, (.08 + i * beat) * 1000)); }); timers.push(setTimeout(hush, (rows[0].length * beat + .5) * 1000));
});

const colours = () => { const s = getComputedStyle(cv); col = { bg: s.getPropertyValue('--bg'), live: s.getPropertyValue('--live'), calm: s.getPropertyValue('--accent') }; paint(); };
SEQUENCES.forEach((s, i) => { const b = el('button', s.name); b.type = 'button'; b.addEventListener('click', () => load(i)); which.append(b); }); load(0); colours(); new ResizeObserver(paint).observe(cv); matchMedia('(prefers-color-scheme: light)').addEventListener('change', colours); document.body.classList.add('ready');

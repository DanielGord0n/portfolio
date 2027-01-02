// MCG: one question followed from a visitor's voice to the answer. The two waves are drawn from the sounds of the words themselves.
import { guess } from './speech.js?v=39';
const box = document.querySelector('.chain'), steps = [...box.querySelectorAll('li')], go = box.querySelector('.run'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), OPEN = { A: 1, O: .95, E: .8, I: .6, U: .55, R: .5, D: .4, P: .22, F: .2, S: .26, C: .3, K: .3, T: .24 };
box.querySelectorAll('.type').forEach((b) => { const t = b.textContent; b.setAttribute('aria-label', t); b.setAttribute('role', 'text'); b.replaceChildren(...[...t].map((c) => Object.assign(document.createElement('i'), { textContent: c }))); b.querySelectorAll('i').forEach((i) => i.setAttribute('aria-hidden', 'true')); });
// how loud each moment is: open vowels are tall, closed lips are short
const waves = new Map([...box.querySelectorAll('.wave')].map((cv) => {
  const { ev, end } = guess(cv.dataset.say), n = 150, v = Array.from({ length: n }, (_, i) => { const t = i / n * end; let s = '_'; for (const [a, k] of ev) if (a <= t) s = k; return s === '_' ? .03 : OPEN[s] ?? .4; });
  const soft = v.map((_, i) => (v[Math.max(0, i - 1)] + v[i] * 2 + v[Math.min(n - 1, i + 1)]) / 4 * (.72 + .28 * Math.abs(Math.sin(i * 12.9898) * Math.cos(i * 4.1)))); return [cv, { v: soft, end }];
}));
const paint = (cv, at = 1) => {
  const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio, 2), { v } = waves.get(cv); if (!r.width) return; const w = cv.width = r.width * d, h = cv.height = r.height * d, g = cv.getContext('2d'), c = getComputedStyle(cv), n = r.width < 500 ? 75 : 150, k = 150 / n, step = w / n; g.fillStyle = c.color;
  for (let i = 0; i < n; i++) { const a = v[Math.floor(i * k)], tall = Math.max(step * .5, a * h * .96), now = i / n <= at; g.globalAlpha = now ? 1 : .22; g.fillRect(i * step, (h - tall) / 2, step * .56, tall); }
};
const all = (at) => waves.forEach((_, cv) => paint(cv, at)); new ResizeObserver(() => all(1)).observe(box); matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => all(1));
let turn = 0;
const run = (ms, f, me) => new Promise((r) => { const from = performance.now(), t = (now) => { if (me !== turn) return r(); const k = Math.min(1, Math.max(0, now - from) / ms); f(k); k < 1 ? requestAnimationFrame(t) : r(); }; requestAnimationFrame(t); });
go.addEventListener('click', async () => {
  const me = ++turn, over = () => me !== turn; if (still) return; box.classList.add('plays'); steps.forEach((s) => s.classList.remove('now', 'past', 'got')); box.querySelectorAll('.in,.look').forEach((n) => n.classList.remove('in', 'look')); all(0); go.textContent = 'Start again';
  for (const s of steps) {
    s.classList.add('now'); const r = s.getBoundingClientRect(); if (r.bottom > innerHeight - 8 || r.top < 70) scrollBy({ top: r.bottom > innerHeight - 8 ? r.bottom - innerHeight + 24 : r.top - 90, behavior: 'smooth' });
    const cv = s.querySelector('.wave'), type = s.querySelectorAll('.type i'), finds = s.querySelectorAll('.finds span');
    if (cv) await run(waves.get(cv).end * 1000, (k) => paint(cv, k), me);
    if (type.length) await run(type.length * 32, (k) => type.forEach((c, i) => c.classList.toggle('in', i < k * type.length)), me);
    if (finds.length) { for (const f of finds) { if (over()) return; f.classList.add('look'); await wait(230); f.classList.remove('look'); } s.classList.add('got'); await wait(500); }
    if (over()) return; await wait(260); if (over()) return; s.classList.remove('now'); s.classList.add('past');
  }
  box.classList.remove('plays'); steps.forEach((s) => s.classList.remove('past', 'got')); go.textContent = 'Follow it again';
});
if (still) go.hidden = true;

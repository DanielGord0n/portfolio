// The wall behind the page: one wall, which forms the shape of whichever section is on screen.
// Demos write to it through `pins`. Everything reads fine without this file.
import { wall, flat } from './wall.js?v=10';
const SRC = '/media/wall/shapes.png?v=10', $$ = (q, r = document) => [...r.querySelectorAll(q)];
const root = document.body, hero = document.querySelector('.hero'), back = document.querySelector('.back'), pause = hero.querySelector('.pause'), links = $$('[data-shape]', hero.querySelector('.list'));
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 900px)'), steps = $$('.step');
let w = null, now = hero, shown = 'logo', timer = 0, held = still, turn = 0; const kept = {}, picks = new Map(), enters = new Map();
export const pins = {
  live(i, h) { kept[i] = h; w?.live(i, h); }, set(o) { w?.set(o); }, show(n) { if (n !== shown) { shown = n; w?.show(n); } },
  pick(step, over, press) { picks.set(step, [over, press]); }, enter(step, fn, leave) { enters.set(step, [fn, leave]); if (now === step) fn(); }, get on() { return !!w; },
};
new IntersectionObserver(([e]) => root.classList.toggle('down', !e.isIntersecting), { rootMargin: '-90% 0px 0px' }).observe(hero);

const place = () => w?.move(small.matches ? (now === hero ? hero.querySelector('.poster') : now.querySelector('.stage')) || back : back, small.matches && now !== hero);
const mark = (n) => links.forEach((a) => a.classList.toggle('now', a.dataset.shape === n));
// The opening keeps going round while it's on screen: logo, face, projects.
const ROUND = ['avatars', 'telltours', 'guidepoint', 'cloud', 'records', 'logo'];
const next = () => { clearTimeout(timer); if (held || now !== hero || !w || document.hidden) return; const n = ROUND[turn++ % ROUND.length]; pins.show(n); mark(n === 'avatars' ? '' : n); timer = setTimeout(next, n === 'avatars' ? 4600 : 3200); };
const again = (ms) => { clearTimeout(timer); timer = setTimeout(next, ms); };
const enter = (s) => {
  if (s === now) return; enters.get(now)?.[1]?.(); now = s; clearTimeout(timer); mark(''); place(); w?.lift(s === hero ? 0 : 1); pins.show(s.dataset.shape); enters.get(s)?.[0]();
  if (s === hero) { turn = 0; again(2600); }
};
let soon = 0; const see = new IntersectionObserver((es) => { for (const e of es) e.target.seen = e.isIntersecting; clearTimeout(soon); soon = setTimeout(() => { const s = steps.find((x) => x.seen); if (s) enter(s); }, 90); }, { rootMargin: '-50% 0px -49% 0px' });
steps.forEach((s) => see.observe(s)); small.addEventListener('change', place);
document.addEventListener('visibilitychange', () => { if (now === hero) again(1200); });

for (const a of $$('[data-shape]:not(.step)')) {
  for (const on of ['pointerenter', 'focusin']) a.addEventListener(on, (e) => { if (e.pointerType === 'touch') return; clearTimeout(timer); pins.show(a.dataset.shape); if (hero.contains(a)) mark(a.dataset.shape); });
}
hero.querySelector('.list').addEventListener('pointerleave', () => again(1500));
pause.addEventListener('click', () => { held = !held; pause.textContent = held ? 'Play' : 'Pause'; pause.setAttribute('aria-label', held ? 'Play the moving wall' : 'Pause the moving wall'); held ? clearTimeout(timer) : next(); });

const spot = (e) => { const r = w.box().getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
const begin = async () => {
  if (navigator.connection?.saveData) return;
  const make = () => { const c = document.createElement('canvas'); (small.matches ? hero.querySelector('.poster') : back).append(c); return c; };
  const ready = (cv, api) => { w = Object.assign(api, { box: () => cv }); for (const i in kept) w.live(+i, kept[i]); root.classList.add('live'); place(); w.lift(now === hero ? 0 : 1); w.show(shown); requestAnimationFrame(() => requestAnimationFrame(() => cv.classList.add('on'))); };
  const plain = async () => { w = null; root.classList.remove('live'); const c = make(); const f = await flat(c, SRC); held = true; pause.hidden = true; ready(c, f); };
  let cv = make();
  try { ready(cv, await wall(cv, { src: SRC, still, onslow: () => { cv.remove(); plain(); } })); } catch { cv.remove(); await plain(); return; }
  if (!still) { pause.hidden = false; if (now === hero) again(2200); }
  if (matchMedia('(hover: hover)').matches && !still) { addEventListener('pointermove', (e) => { if (w) w.point(...spot(e)); }, { passive: true }); document.documentElement.addEventListener('pointerleave', () => w?.leave()); }
};
const free = (e) => !e.target.closest('a,button,input,label,p,video');
for (const s of steps) {
  s.addEventListener('pointermove', (e) => { const p = picks.get(s); if (p && w && s === now) s.style.cursor = free(e) && p[0](w.cell(...spot(e))) ? 'pointer' : ''; });
  s.addEventListener('click', (e) => { const p = picks.get(s); if (p && w && s === now && free(e)) p[1](w.cell(...spot(e))); });
}
document.readyState === 'complete' ? begin() : addEventListener('load', begin);

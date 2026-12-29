// The home page's opening: a wall of metal pins that forms the logo, my face and a shape for each project.
import { wall, flat } from './wall.js?v=14';
const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const box = $('.wallbox'), pause = $('.pause'), links = $$('.list a');

/* The pin wall: logo, face, projects, for as long as it's on screen */
const ROUND = ['avatars', 'telltours', 'guidepoint', 'cloud', 'records', 'logo']; let w = null, turn = 0, timer = 0, held = still, sunk = false;
const mark = (n) => links.forEach((a) => a.classList.toggle('now', a.dataset.shape === n));
const next = () => { clearTimeout(timer); if (held || sunk || !w || document.hidden) return; const n = ROUND[turn++ % ROUND.length]; w.show(n); mark(n === 'avatars' ? '' : n); timer = setTimeout(next, n === 'avatars' ? 4600 : 3200); };
const again = (ms) => { clearTimeout(timer); timer = setTimeout(next, ms); };
const sink = (on) => { if (on === sunk) return; sunk = on; clearTimeout(timer); if (!w) return; if (on) w.leave(); else again(900); }; // nothing moves while the wall is off screen
const startWall = async () => {
  const make = () => { const c = document.createElement('canvas'); box.append(c); return c; }; let c = make();
  // the still picture stays until the live wall has drawn itself and faded in over it
  const ready = async (cv, api) => { await api.drawn?.(); if (!cv.isConnected) return; w = api; cv.classList.add('on'); setTimeout(() => { if (cv.isConnected) document.body.classList.add('live'); }, 600); };
  const plain = async () => { const f = make(); ready(f, await flat(f, '/media/wall/shapes-2.png')); held = true; pause.hidden = true; };
  try { await ready(c, await wall(c, { src: '/media/wall/shapes-2.png', still, onslow: () => { document.body.classList.remove('live'); c.remove(); w = null; plain(); } })); } catch { c.remove(); return plain(); }
  if (!still) { pause.hidden = false; again(2200); }
};
for (const a of links) for (const on of ['pointerenter', 'focus']) a.addEventListener(on, () => { if (!w || sunk) return; clearTimeout(timer); w.show(a.dataset.shape); mark(a.dataset.shape); });
$('.list').addEventListener('pointerleave', () => again(1500)); document.addEventListener('visibilitychange', () => again(1200));
pause.addEventListener('click', () => { held = !held; pause.textContent = held ? 'Play' : 'Pause'; pause.setAttribute('aria-label', held ? 'Play the moving wall' : 'Pause the moving wall'); held ? clearTimeout(timer) : next(); });
if (matchMedia('(hover: hover)').matches && !still) addEventListener('pointermove', (e) => { if (w && !sunk) { const r = box.getBoundingClientRect(); w.point((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); } }, { passive: true });
// Press the wall: a ring of light runs out from your finger and the next shape comes up
$('.hero').addEventListener('click', (e) => { if (!w?.drop || sunk || e.target.closest('a,button,.who p')) return; const r = box.getBoundingClientRect(); w.drop((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); if (still) return; const n = ROUND[turn++ % ROUND.length]; clearTimeout(timer); setTimeout(() => { w?.show(n); mark(n === 'avatars' ? '' : n); }, 120); if (!held) timer = setTimeout(next, 5200); });
new IntersectionObserver(([e]) => { sink(!e.isIntersecting); document.body.classList.toggle('down', !e.isIntersecting); }, { rootMargin: '-35% 0px 0px 0px' }).observe($('.hero'));
document.readyState === 'complete' ? startWall() : addEventListener('load', startWall);

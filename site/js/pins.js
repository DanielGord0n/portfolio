// The home page's opening: a wall of metal pins that forms the logo, my face and a shape for each project.
import { wall, flat } from './wall.js?v=15';
const $ = (q) => document.querySelector(q), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const box = $('.wallbox'), pause = $('.pause'), hero = $('.hero');

/* The pin wall: my face, then the logo, and back. It waits while someone is drawing on it. */
const ROUND = ['logo', 'avatars']; let w = null, turn = 0, timer = 0, held = still, sunk = false;
const next = () => { clearTimeout(timer); if (held || sunk || !w || document.hidden) return; w.show(ROUND[turn++ % ROUND.length]); timer = setTimeout(next, 6500); };
const again = (ms) => { clearTimeout(timer); timer = setTimeout(next, ms); };
const sink = (on) => { if (on === sunk) return; sunk = on; clearTimeout(timer); if (!w) return; if (on) w.leave(); else again(900); }; // nothing moves while the wall is off screen
const startWall = async () => {
  const make = () => { const c = document.createElement('canvas'); box.append(c); return c; }; let c = make();
  // the still picture stays until the live wall has drawn itself and faded in over it
  const ready = async (cv, api) => { await api.drawn?.(); if (!cv.isConnected) return; w = api; cv.classList.add('on'); setTimeout(() => { if (cv.isConnected) document.body.classList.add('live'); }, 600); };
  const plain = async () => { const f = make(); ready(f, await flat(f, '/media/wall/shapes-3.png')); held = true; $('.wallnote').hidden = true; };
  try { await ready(c, await wall(c, { src: '/media/wall/shapes-3.png', still, shape: 'avatars', onslow: () => { document.body.classList.remove('live'); c.remove(); w = null; plain(); } })); } catch { c.remove(); return plain(); }
  $('.wallnote').hidden = false; if (still) pause.hidden = true; else again(2600);
};
document.addEventListener('visibilitychange', () => again(1200));
pause.addEventListener('click', () => { held = !held; pause.textContent = held ? 'Play' : 'Pause'; pause.setAttribute('aria-label', held ? 'Let the wall change again' : 'Stop the wall changing'); held ? clearTimeout(timer) : next(); });
/* Point at the wall and the pins lean to you. With a mouse, moving draws; with a finger, a sideways stroke does. */
const at = (e) => { const r = box.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }, busy = (e) => e.target.closest('a,button,.who');
hero.addEventListener('pointermove', (e) => { if (!w || sunk) return; if (e.pointerType === 'mouse' && !still) w.point(...at(e)); if (busy(e)) return w.up(); for (const q of e.getCoalescedEvents?.() ?? [e]) w.pen(...at(q)); if (!held) again(5000); }, { passive: true });
hero.addEventListener('pointerdown', (e) => { if (!w || sunk || busy(e)) return; w.up(); w.pen(...at(e)); w.drop(...at(e)); if (!held) again(5000); });
for (const n of ['pointerup', 'pointercancel', 'pointerleave']) hero.addEventListener(n, () => w?.up());
new IntersectionObserver(([e]) => { sink(!e.isIntersecting); document.body.classList.toggle('down', !e.isIntersecting); }, { rootMargin: '-35% 0px 0px 0px' }).observe(hero);
document.readyState === 'complete' ? startWall() : addEventListener('load', startWall);

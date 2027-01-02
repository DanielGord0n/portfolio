// The home page's opening. A wall of metal pins makes my face. If face.js names a face, the pins sink when you ask something and it's standing there.
import { FACE } from './face.js?v=39';
import { wall, flat } from './wall.js?v=39';
const $ = (q) => document.querySelector(q), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const box = $('.wallbox'), hero = $('.hero'), me = $('.hero .pic'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
// where the pins' face goes, so it sits exactly where my real one will: tile point 71.8, 84.5 is the middle of my face
const fit = (r) => { const m = me.getBoundingClientRect(), zoom = 1.3, unit = m.width * .0047 * zoom; me.style.setProperty('--pitch', `${unit}px`); return { unit, zoom, x: m.left - r.left + m.width * .455, y: m.top - r.top + m.width * .386, at: [71.8, 84.5] }; };
let w = null, sunk = false; const small = matchMedia('(max-width:900px)').matches, face = () => { const r = box.getBoundingClientRect(), m = me.getBoundingClientRect(); return [(m.left + m.width * .455 - r.left) / r.width, (m.top + m.width * .43 - r.top) / r.height]; };

/* The pins stay until someone asks me something. Then the 3D me comes through them, or the still picture of it if 3D isn't ready or won't run here. */
const mine = new Promise((r) => { hero.addEventListener('me', (e) => r(e.detail), { once: true }); hero.addEventListener('nome', () => r(null), { once: true }); });
hero.addEventListener('me', (e) => { if (hero.classList.contains('here')) e.detail.feel('smile', 2); });
const sink = () => { w?.live(0, new Float32Array(144 * 144)); w?.show('live0'); };
if (FACE) hero.addEventListener('ask', async () => {
  const p = await Promise.race([mine, wait(900)]); await me.querySelector(':scope>picture img').decode().catch(() => {});
  sink(); hero.classList.add('here'); if (still) return;
  hero.classList.add('comes'); await wait(700); p?.feel('smile', 2.6); await wait(850); hero.classList.remove('comes');
}, { once: true });
const startWall = async () => {
  if (navigator.connection?.saveData) return;
  const c = document.createElement('canvas'); box.append(c);
  const shown = (cv) => { cv.classList.add('on'); setTimeout(() => { if (cv.isConnected) document.body.classList.add('live'); }, 600); };
  try {
    const api = await wall(c, { src: '/media/wall/shapes-3.png', still, fit, shape: 'avatars', onslow: () => { document.body.classList.remove('live'); c.remove(); w = null; } });
    await api.drawn?.(); if (!c.isConnected) return; w = api; if (hero.classList.contains('here')) sink(); shown(c);
    if (small && !still) setTimeout(() => { if (!sunk) w?.drop(...face()); }, 1100); // one ring runs out from my face, so it's plain that the pins move
  } catch { c.remove(); const f = document.createElement('canvas'); box.append(f); await flat(f, '/media/wall/shapes-3.png').catch(() => {}); }
};
/* Point at the wall and the pins lean to you. With a mouse, moving draws; with a finger, a sideways stroke does. */
const at = (e) => { const r = box.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }, busy = (e) => e.target.closest('a,button,.who h1,.board');
hero.addEventListener('pointermove', (e) => { if (!w || sunk) return; if (e.pointerType === 'mouse' && !still) w.point(...at(e)); if (busy(e)) return w.up(); for (const q of e.getCoalescedEvents?.() ?? [e]) w.pen(...at(q)); }, { passive: true });
hero.addEventListener('pointerdown', (e) => { if (!w || sunk || busy(e)) return; w.up(); w.pen(...at(e)); w.drop(...at(e)); });
for (const n of ['pointerup', 'pointercancel', 'pointerleave']) hero.addEventListener(n, () => w?.up());
/* When I talk, the loud words send a ring out through the pins */
hero.addEventListener('beat', () => { if (!FACE || !w || sunk) return; w.drop(...face()); });
new IntersectionObserver(([e]) => { sunk = !e.isIntersecting; if (sunk) w?.leave(); document.body.classList.toggle('down', sunk); }, { rootMargin: '-35% 0px 0px 0px' }).observe(hero);
document.readyState === 'complete' ? startWall() : addEventListener('load', startWall);

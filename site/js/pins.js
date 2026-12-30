// The home page's opening. A wall of metal pins makes my face, then the pins sink and the 3D me is standing there.
import { wall, flat } from './wall.js?v=28';
const $ = (q) => document.querySelector(q), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const box = $('.wallbox'), hero = $('.hero'), me = $('.hero .pic'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
// where the pins' face goes, so it sits exactly where my real one will: tile point 71.8, 84.5 is the middle of my face
const fit = (r) => { const m = me.getBoundingClientRect(), zoom = 1.3, unit = m.width * .0047 * zoom; me.style.setProperty('--pitch', `${unit}px`); return { unit, zoom, x: m.left - r.left + m.width * .455, y: m.top - r.top + m.height * .449, at: [71.8, 84.5] }; };
let w = null, sunk = false, been = false; try { been = !!sessionStorage.seen; sessionStorage.seen = 1; } catch { /* private window */ }

/* The 3D me (or the still picture of it, if 3D won't run here) says it's ready through ask.js */
const mine = new Promise((r) => { hero.addEventListener('me', (e) => r(e.detail), { once: true }); hero.addEventListener('nome', () => r(null), { once: true }); setTimeout(() => r(null), 9000); });
hero.addEventListener('me', (e) => { if (hero.classList.contains('here')) e.detail.feel('smile', 2); });
const only = new URLSearchParams(location.search).has('pins'); // ?pins: the pin face stays until you ask something, to compare the two openings
const arrive = async (quick) => {
  if (only && !quick) await new Promise((r) => hero.addEventListener('ask', r, { once: true }));
  const p = await mine, img = me.querySelector(':scope>picture img'); await img.decode().catch(() => {}); if (hero.classList.contains('here')) return;
  if (w) { w.live(0, new Float32Array(144 * 144)); w.show('live0'); }
  hero.classList.add('here'); if (still || quick) return p?.feel('smile', 2);
  hero.classList.add('comes'); await wait(700); p?.feel('smile', 2.6); await wait(850); hero.classList.remove('comes');
};
const startWall = async () => {
  if ((been || still) && !only) arrive(true); if (!matchMedia('(min-width:901px)').matches || navigator.connection?.saveData) { if (only || (!been && !still)) { await wait(700); arrive(); } return; } // phones get the picture of the wall
  const c = document.createElement('canvas'); box.append(c);
  const shown = (cv) => { cv.classList.add('on'); setTimeout(() => { if (cv.isConnected) document.body.classList.add('live'); }, 600); };
  const plain = async () => { const f = document.createElement('canvas'); box.append(f); try { await flat(f, '/media/wall/shapes-3.png'); } catch { /* the picture stays */ } arrive(); };
  try {
    const api = await wall(c, { src: '/media/wall/shapes-3.png', still, fit, shape: !only && (been || still) ? 'live0' : 'avatars', onslow: () => { document.body.classList.remove('live'); c.remove(); w = null; arrive(true); } });
    await api.drawn?.(); if (!c.isConnected) return; w = api; shown(c);
  } catch { c.remove(); return plain(); }
  if ((been || still) && !only) return;
  await wait(1500); arrive();
};
/* Point at the wall and the pins lean to you. With a mouse, moving draws; with a finger, a sideways stroke does. */
const at = (e) => { const r = box.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }, busy = (e) => e.target.closest('a,button,.who h1,.board');
hero.addEventListener('pointermove', (e) => { if (!w || sunk) return; if (e.pointerType === 'mouse' && !still) w.point(...at(e)); if (busy(e)) return w.up(); for (const q of e.getCoalescedEvents?.() ?? [e]) w.pen(...at(q)); }, { passive: true });
hero.addEventListener('pointerdown', (e) => { if (!w || sunk || busy(e)) return; w.up(); w.pen(...at(e)); w.drop(...at(e)); });
for (const n of ['pointerup', 'pointercancel', 'pointerleave']) hero.addEventListener(n, () => w?.up());
/* When I talk, the loud words send a ring out through the pins */
hero.addEventListener('beat', () => { if (!w || sunk) return; const r = box.getBoundingClientRect(), m = me.getBoundingClientRect(); w.drop((m.left + m.width * .455 - r.left) / r.width, (m.top + m.height * .5 - r.top) / r.height); });
new IntersectionObserver(([e]) => { sunk = !e.isIntersecting; if (sunk) w?.leave(); document.body.classList.toggle('down', sunk); }, { rootMargin: '-35% 0px 0px 0px' }).observe(hero);
document.readyState === 'complete' ? startWall() : addEventListener('load', startWall);

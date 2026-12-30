// The five projects on the home page. One is open at a time, and its own scene runs in it: these are the real scenes, not videos.
import { slide } from './slide.js?v=18'; import { traffic } from './traffic.js?v=18'; import { trays } from './trays.js?v=18'; import { MAIL } from './mail.js?v=18'; import { SEQUENCES } from './sequences.js?v=18';
const $$ = (q) => [...document.querySelectorAll(q)], still = matchMedia('(prefers-reduced-motion: reduce)').matches, calm = still || navigator.connection?.saveData, light = matchMedia('(prefers-color-scheme: light)'), mouse = matchMedia('(hover: hover) and (pointer: fine)').matches, wide = matchMedia('(min-width: 901px)');
const canvas = (box) => { const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); box.append(c); return c; };

/* Each one has start(), stop() and move(x, y), with x and y from 0 to 1 */
const city = (box) => { // TellTours: the camera follows you around the harbour
  let c = null, cv, raf = 0, on = false, last = 0, clock = 12, used = 0, x = .5, a = 0, slow = 0, dead = false; const tick = (now) => { raf = 0; if (!on) return; if (now - used < 5000) raf = requestAnimationFrame(tick); const dt = Math.min(.1, (now - last) / 1000), ease = Math.min(1, Math.max(0, (5000 - now + used) / 1200)); last = now; clock += dt * ease; a += ((mouse ? (x - .5) * -34 : Math.sin(clock * .25) * 9) - a) * (1 - Math.exp(-dt * 3)); if (dt > .06 && ++slow > 12) { dead = true; cv.classList.remove('on'); return stop(); } const r = a * Math.PI / 180, s = Math.sin(r), k = Math.cos(r); c.draw({ eye: [-330 * k + 1330 * s, -330 * s - 1330 * k, 40], at: [40 * k, 40 * s, 190], fov: .7, sx: wide.matches ? -.3 : 0, sy: wide.matches ? -.12 : .05, night: light.matches ? 0 : 1, time: clock }); };
  const stop = () => { on = false; cancelAnimationFrame(raf); };
  return { async start() { if (dead || on) return; on = true; if (!c) { cv = canvas(box); try { const m = await import('./toronto.js?v=18'); c = m.toronto(cv, await m.read('/media/toronto-1.bin.gz'), true); } catch { dead = true; return stop(); } } if (!on) return; last = used = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); cv.classList.add('on'); }, stop, move(u) { x = u; used = performance.now(); if (!raf && on) { last = used; raf = requestAnimationFrame(tick); } } };
};
const mail = (box) => { // Guidepoint: the model gets stricter and looser, and slips move to a person and back
  const el = box.querySelector('.trays'), t = trays(el); (innerWidth < 640 ? MAIL.slice(0, 7) : MAIL).forEach(([m, p]) => t.add(m, p)); t.need(.6); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('ready'))); let timer = 0, k = 0; const TRY = [.9, .99, .9, .3, .6];
  return { start() { clearInterval(timer); if (!mouse) { k = 0; timer = setInterval(() => { t.need(TRY[k++]); if (k === 2) clearInterval(timer); }, 2200); }; }, stop() { clearInterval(timer); }, move(x) { t.need(.3 + Math.round(x * 14) / 14 * .69); } };
};
const face = (box) => { // MCG: my face in pins. It turns to you, and the lips move
  let w = null, cv, on = false, timer = 0, busy = false; return { async start() { on = true; if (!w && !busy) { busy = true; cv = canvas(box); try { const m = await import('./wall.js?v=18'); w = await m.wall(cv, { src: '/media/wall/shapes-3.png', solo: true, wide: 3.2, shape: 'avatars', onslow: () => { cv.remove(); on = false; w = null; } }); } catch { cv.remove(); return; } } if (!on || !w) return; requestAnimationFrame(() => cv.classList.add('on')); clearInterval(timer); let t = 0; timer = setInterval(() => { t += .06; if (t > 4.5) clearInterval(timer); w?.set({ mouth: t > 4.5 ? 0 : Math.max(0, Math.sin(t * 9) * Math.sin(t * 2.3 + 1)) * .8 }); }, 60); }, stop() { on = false; clearInterval(timer); w?.set({ mouth: 0 }); w?.leave(); }, move(x, y) { w?.point(x, y); } };
};
const queue = (box) => { // WellnessLiving: the extra servers start and the line clears, then they stop and it builds up again
  const t = traffic(box.querySelector('canvas')); let timer = 0; return { start() { clearTimeout(timer); timer = setTimeout(() => { t.extra(true); timer = setTimeout(() => t.extra(false), 3000); }, 1100); }, stop() { clearTimeout(timer); t.extra(false); }, move() {} };
};
const signs = (box) => { // Math: the copy slides along
  const s = slide(box.querySelector('canvas'), {}); s.rows(SEQUENCES.at(-1).rows.map((r) => [...r].map((c) => (c === '+' ? 1 : -1)))); s.to(5, true); let timer = 0, k = 5;
  return { start() { clearInterval(timer); if (!mouse) { let n = 0; timer = setInterval(() => { k = k % 24 + 3; s.to(k); if (++n > 3) clearInterval(timer); }, 1200); } }, stop() { clearInterval(timer); }, move(x) { s.to(1 + Math.round(x * 40)); } };
};
const bands = $$('.band').map((el, i) => { const box = el.querySelector('.pic'), make = [city, mail, face, queue, signs][i]; return { el, box, make, run: i === 0 || i === 2 ? null : make(box) }; });
let now = null; const open = (b) => { if (b === now) return; now?.run?.stop(); now = b; bands.forEach((q) => q.el.classList.toggle('open', q === b)); if (calm) return; b.run ??= b.make(b.box); b.run.start(); };
const rest = () => { now?.run?.stop(); };
if (mouse) for (const b of bands) { b.el.addEventListener('pointerenter', () => open(b)); b.el.addEventListener('pointermove', (e) => { const r = b.box.getBoundingClientRect(); if (now === b && !calm) b.run?.move(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))); }, { passive: true }); }
for (const b of bands) b.el.addEventListener('focus', () => { if (b.el.matches(':focus-visible')) open(b); });
bands[0].el.classList.add('open'); if (wide.matches) new IntersectionObserver(([e]) => { if (e.isIntersecting) { const b = now || bands[0]; now = null; open(b); } else rest(); }, { threshold: .3 }).observe(document.querySelector('.work'));
else { const see = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) open(bands.find((v) => v.box === e.target)); }, { rootMargin: '-40% 0px -40% 0px' }); bands.forEach((b) => see.observe(b.box)); }
document.addEventListener('visibilitychange', () => { if (document.hidden) rest(); else if (now && !calm) now.run?.start(); });

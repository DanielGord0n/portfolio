// The five projects on the home page. Each scene is the real one from its own page, and it starts when you reach it.
import { garble } from './garble.js?v=39'; import { slide } from './slide.js?v=39'; import { traffic } from './traffic.js?v=39'; import { SEQUENCES } from './sequences.js?v=39';
const $ = (q) => document.querySelector(q), still = matchMedia('(prefers-reduced-motion: reduce)').matches, calm = still || navigator.connection?.saveData, light = matchMedia('(prefers-color-scheme: light)'), wide = matchMedia('(min-width: 901px)').matches, fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
/* in(): you can see it. out(): you can't any more. */
const watch = (el, go, out = () => {}, margin = '-12% 0px') => new IntersectionObserver((l) => (l.at(-1).isIntersecting ? go() : out()), { rootMargin: margin }).observe(el);
const point = (el, f) => fine && el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); f((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, e); }, { passive: true });

{ // TellTours: the harbour at dusk or in the morning, with the name in the sky behind the skyline
  const el = $('.tt'), box = el.querySelector('.pic'), film = el.querySelector('video'); let city = null, cv, on = false, raf = 0, last = 0, clock = 12, x = null, a = 0, slow = 0, dead = false, from = 0;
  const tick = (now) => { raf = 0; if (!on || dead) return; const dt = Math.min(.1, (now - last) / 1000); last = now; clock += dt; if (dt > .05 && ++slow > 20) { dead = true; return; } const r = el.getBoundingClientRect(), p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight)); a += ((x === null ? p * 9 : (x - .5) * -16) - a) * (1 - Math.exp(-dt * 3)); const t = a * Math.PI / 180, s = Math.sin(t), k = Math.cos(t);
    city.draw({ eye: [-330 * k + 1330 * s, -330 * s - 1330 * k, 40], at: [40 * k, 40 * s, 190], fov: wide ? .6 : .62, sx: wide ? -.26 : -.3, sy: wide ? -.1 : .02, word: wide ? [.025, .115, .95] : [.045, .15, .91], night: light.matches ? 0 : 1, time: clock }); cv.classList.add('on');
    if (wide || now - from < 9000) raf = requestAnimationFrame(tick); };
  const wake = () => { if (!raf && on && city && !dead) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  // the picture is there first; the city is built in small steps once the page is up and you're within a screen of it
  const build = async () => { if (calm || dead || cv) return; cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); box.append(cv); try { const m = await import('./toronto.js?v=39'), data = await m.read('/media/toronto-1.bin.gz'); await document.fonts.load('600 40px Familjen'); city = await m.toronto(cv, data, !wide, 'TellTours'); new ResizeObserver(() => { city.size(); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }).observe(cv); wake(); } catch { dead = true; cv.remove(); } };
  const begin = () => setTimeout(() => watch(el, build, undefined, '110% 0px'), 500); document.readyState === 'complete' ? begin() : addEventListener('load', begin);
  watch(el, () => { on = true; from = performance.now(); if (film.offsetParent && !calm) { if (!film.src) { const n = light.matches ? 'ride-light' : 'ride'; film.src = `/media/${n}.${film.canPlayType('video/webm; codecs="vp9"') ? 'webm' : 'mp4'}`; } film.play().catch(() => {}); }
    wake(); }, () => { on = false; film.pause(); }, '20% 0px');
  film.poster = light.matches ? '/media/ride-light-poster.webp' : '/media/ride-poster.webp'; point(el, (u) => { x = u; }); el.addEventListener('pointerleave', () => { x = null; }); addEventListener('scroll', () => { from = performance.now(); wake(); }, { passive: true }); light.addEventListener('change', wake);
}
{ let there = false; watch($('.scene.gp'), () => { if (!there) { there = true; import('./map.js?v=39'); } }, undefined, '40% 0px'); } // Guidepoint
{ // MCG: the passage comes out of the file code, and goes back when you leave
  const el = $('.mcg'), w = garble(el.querySelector('.pic'), 'We close at four on Fridays.', el.querySelector('.cap')); let timer = 0;
  if (still) w.to(1); else watch(el, () => { clearTimeout(timer); timer = setTimeout(() => w.to(1), 900); }, () => { clearTimeout(timer); w.to(0); }, '-22% 0px');
  if (fine) { el.addEventListener('pointerenter', () => { clearTimeout(timer); w.to(0); timer = setTimeout(() => w.to(1), 1500); }); }
}
{ // WellnessLiving: the extra servers start and the line clears, then they stop and it builds up again
  const t = traffic($('.wl canvas')); let timer = 0, now = false; const turn = () => { now = !now; t.extra(now); timer = setTimeout(turn, now ? 2400 : 4600); }; if (!calm) watch($('.wl'), () => { clearTimeout(timer); timer = setTimeout(turn, 900); }, () => clearTimeout(timer));
}
{ // Math: the copy slides along, or follows the mouse
  const s = slide($('.math canvas'), {}); s.rows(SEQUENCES.at(-1).rows.map((r) => [...r].map((c) => (c === '+' ? 1 : -1)))); s.to(5, true); let timer = 0, k = 5; if (!calm) watch($('.math'), () => { clearInterval(timer); timer = setInterval(() => { k = k % 24 + 3; s.to(k); }, 1500); }, () => clearInterval(timer)); point($('.math'), (u) => { clearInterval(timer); if (!still) s.to(1 + Math.round(u * 40)); });
}
{ // The menu takes the colour of the scene it's over
  const bar = $('.bar'), all = [...document.querySelectorAll('.tt,.scene.gp,.mcg,.math')], paint = () => { const s = all.find((e) => { const r = e.getBoundingClientRect(); return r.top <= 33 && r.bottom > 33; }), c = s && getComputedStyle(s); bar.classList.toggle('over', !!s); bar.style.cssText = s ? `--over:${c.backgroundColor};--word:${c.color}` : ''; };
  const line = () => { const o = new IntersectionObserver(paint, { rootMargin: `-32px 0px ${34 - innerHeight}px 0px` }); all.forEach((e) => o.observe(e)); return o; }; let o = line(); addEventListener('resize', () => { o.disconnect(); o = line(); }); light.addEventListener('change', () => requestAnimationFrame(paint));
}

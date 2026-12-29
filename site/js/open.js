// The opening and the walk: one sticky view. The pins sink as you scroll, and Rome rises in their place.
import { wall, flat } from './wall.js?v=10';
import { read, city, along } from './city.js?v=1';
const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)], still = matchMedia('(prefers-reduced-motion: reduce)').matches, day = matchMedia('(prefers-color-scheme: light)');
const SAID = [[["The",0.12],["Colosseum",0.38],["is",1.02],["the",1.22],["largest",1.47],["ancient",1.99],["amphitheatre",2.5],["ever",3.34],["built.",3.66]],[["Work",4.47],["began",4.88],["under",5.37],["the",5.86],["emperor",6.19],["Vespasian",6.85],["in",7.67],["72,",7.91],["and",8.16],["his",8.43],["son",8.7],["Titus",8.97],["finished",9.38],["it",9.99],["in",10.19],["AD",10.39],["80.",10.6]],[["It",11.22],["could",11.42],["hold",11.83],["an",12.17],["estimated",12.37],["50,000",13.04],["to",13.52],["80,000",13.72],["people,",14.19],["who",14.67],["came",14.89],["for",15.17],["gladiator",15.39],["contests,",15.96],["animal",16.46],["hunts",16.94],["and,",17.35],["for",17.69],["a",17.96],["short",18.1],["time,",18.51],["even",18.85],["mock",19.17],["sea",19.48],["battles.",19.74]]]; // when each word is spoken in media/rome-story.mp3
const trip = $('.trip'), view = $('.view'), box = $('.wallbox'), rome = $('.rome'), intro = $('.intro'), pause = $('.pause'), links = $$('.list a'), beats = $$('.beats li').map((el) => ({ el, a: +el.dataset.from, b: +el.dataset.to }));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
document.body.classList.add('moves');

/* The pin wall: logo, face, projects, for as long as it's on screen */
const ROUND = ['avatars', 'telltours', 'guidepoint', 'cloud', 'records', 'logo']; let w = null, turn = 0, timer = 0, held = still, sunk = false;
const mark = (n) => links.forEach((a) => a.classList.toggle('now', a.dataset.shape === n));
const next = () => { clearTimeout(timer); if (held || sunk || !w || document.hidden) return; const n = ROUND[turn++ % ROUND.length]; w.show(n); mark(n === 'avatars' ? '' : n); timer = setTimeout(next, n === 'avatars' ? 4600 : 3200); };
const again = (ms) => { clearTimeout(timer); timer = setTimeout(next, ms); };
const sink = (on) => { if (on === sunk || !w) return; sunk = on; clearTimeout(timer); mark(''); if (on) { w.live(0, new Float32Array(144 * 144)); w.show('live0'); w.leave(); } else { w.show('logo'); turn = 0; again(2600); } };
const startWall = async () => {
  const make = () => { const c = document.createElement('canvas'); box.append(c); return c; }; let c = make();
  const ready = (cv, api) => { w = api; document.body.classList.add('live'); requestAnimationFrame(() => requestAnimationFrame(() => cv.classList.add('on'))); };
  const plain = async () => { const f = make(); ready(f, await flat(f, '/media/wall/shapes-2.png')); held = true; pause.hidden = true; };
  try { ready(c, await wall(c, { src: '/media/wall/shapes-2.png', still, onslow: () => { c.remove(); w = null; plain(); } })); } catch { c.remove(); return plain(); }
  if (!still) { pause.hidden = false; again(2200); }
};
for (const a of links) for (const on of ['pointerenter', 'focus']) a.addEventListener(on, () => { if (!w || sunk) return; clearTimeout(timer); w.show(a.dataset.shape); mark(a.dataset.shape); });
$('.list').addEventListener('pointerleave', () => again(1500)); document.addEventListener('visibilitychange', () => again(1200));
pause.addEventListener('click', () => { held = !held; pause.textContent = held ? 'Play' : 'Pause'; pause.setAttribute('aria-label', held ? 'Play the moving wall' : 'Pause the moving wall'); held ? clearTimeout(timer) : next(); });
if (matchMedia('(hover: hover)').matches && !still) addEventListener('pointermove', (e) => { if (w && !sunk && T < .4) { const r = box.getBoundingClientRect(); w.point((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); } }, { passive: true });

/* The walk. Times are in window heights scrolled; distances in metres. */
const LOOK = {
  night: { bg: [.024, .039, .031], sky: [.30, .42, .38], lamp: [.95, 1.05, 1], L: [-.62, .42, .66], wall: [.205, .295, .26], mark: [.74, .79, .77], ground: [.05, .085, .075], street: [.15, .23, .2], park: [.05, .17, .115], path: [.27, .87, .58], core: [1, 1, 1] },
  day: { bg: [.875, .89, .882], sky: [.62, .66, .65], lamp: [.42, .42, .4], L: [-.62, .42, .66], wall: [.97, .98, .975], mark: [.05, .47, .3], ground: [.78, .81, .8], street: [.93, .95, .94], park: [.62, .76, .68], path: [.03, .42, .26], core: [1, 1, 1] },
};
const WALKED = [[1.9, 1], [2.7, 1], [3.95, 1172], [4.6, 1172], [5.75, 1941], [9, 1941]];
const SHOTS = [ // t, x, y, z, distance, heading, pitch, how far up the picture sits
  [0, -470, 260, 0, 1500, -14, 89, 0], [.95, -540, 300, 0, 1150, -6, 88, 0], [1.45, -600, 325, 5, 820, 40, 70, .05], [2.05, -633, 346, 16, 270, 168, 27, .34], [2.65, -633, 346, 16, 250, 187, 25, .34],
  [3.2, 'me', 0, 4, 270, 150, 40, .1], [3.98, -114, -92, 18, 390, 176, 25, .34], [4.55, -114, -92, 18, 370, 190, 23, .34], [5.1, 'me', 0, 4, 330, 143, 33, .1], [5.85, 640, -588, 12, 520, 134, 29, .36], [6.7, 640, -588, 12, 480, 158, 26, .36], [7.6, 640, -588, 12, 640, 182, 30, .5],
];
const line = (k, t) => { let i = 1; while (i < k.length - 1 && k[i][0] < t) i++; return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * ease(k[i - 1][0], k[i][0], t); };
const HOLD = [1.2, 2.35, 4.25, 6.2, 7.6]; // with motion turned off, one fixed view per caption
let data = null, c = null, keys = null, T = 0, want = 0, raf = 0, last = 0, ringAt = -1, ringT = 0;
const shot = (t) => { // a smooth curve through the shots, so the camera never stops dead
  let i = 1; while (i < keys.length - 1 && keys[i][0] < t) i++; const a = keys[i - 1], b = keys[i], p = keys[i - 2] || a, n = keys[i + 1] || b, h = b[0] - a[0], u = clamp((t - a[0]) / h), u2 = u * u, u3 = u2 * u;
  return a.map((v, j) => { const m0 = p === a ? 0 : (b[j] - p[j]) / (b[0] - p[0]), m1 = n === b ? 0 : (n[j] - v) / (n[0] - a[0]); return (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * b[j] + (u3 - u2) * h * m1; });
};
const lit = (t) => [ease(1.7, 2.05, t), ease(3.6, 3.95, t), ease(5.35, 5.75, t)];
const paint = (now) => {
  const q = shot(T), walked = line(WALKED, T), me = along(data, walked), stop = T > 5.7 ? 3 : T > 3.9 && T < 4.7 ? 2 : T > 1.9 && T < 2.75 ? 1 : 0; if (stop !== ringAt) { ringAt = stop; ringT = now; }
  const ring = ringAt && !still ? (now - ringT) / 1000 * 95 : 999;
  c.draw({ at: [q[1], q[2]], z: q[3], dist: q[4], az: q[5], pitch: q[6], shift: q[7], grow: ease(.12, 1.2, T) * 3400, walked: T > 1.6 ? walked : 0, me, ring, lit: lit(T) });
  return ring < 160;
};
const tick = (now) => {
  raf = 0; const dt = Math.min(.05, (now - last) / 1000); last = now; T += (want - T) * (still ? 1 : 1 - Math.exp(-dt * 11)); if (Math.abs(want - T) < .0006) T = want;
  const more = c && T > .08 && T < 8.2 ? paint(now) : false; rome.style.opacity = c ? ease(.1, .5, T) : 0; intro.style.opacity = 1 - ease(.12, .5, T); intro.style.visibility = T > .55 ? 'hidden' : ''; box.style.visibility = c && T > .55 ? 'hidden' : '';
  if (T !== want || more) raf = requestAnimationFrame(tick);
};
const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
const scrolled = () => {
  const h = view.clientHeight, t = (scrollY - trip.offsetTop) / h; document.body.classList.toggle('down', t > .6); if (document.body.classList.contains('nocity')) return sink(t > .9);
  want = still ? (t < .55 ? 0 : HOLD[Math.max(0, beats.findIndex((b) => t < b.b))]) : clamp(t, 0, 9); view.classList.toggle('walking', t > .8 && t < 6.9); sink(t > .12);
  for (const b of beats) b.el.classList.toggle('on', t >= b.a && t < b.b); if (!beats[3].el.classList.contains('on')) hush(); wake();
};
const flatten = () => { document.body.classList.add('nocity'); intro.style.cssText = box.style.cssText = ''; scrolled(); };
const startCity = async () => {
  if (navigator.connection?.saveData) return flatten(); try { data = await read('/media/rome-1.bin.gz'); keys = SHOTS.map((s) => (s[1] === 'me' ? [s[0], ...along(data, line(WALKED, s[0])), ...s.slice(3)] : s)); c = city(rome, data, () => (day.matches ? LOOK.day : LOOK.night)); } catch (e) { console.warn('The walk needs WebGL2.', e); return flatten(); }
  if (T > .3) paint(performance.now()); else { T = .5; paint(performance.now()); T = want; } wake(); new ResizeObserver(() => { c.size(); wake(); }).observe(rome); day.addEventListener('change', wake);
};

/* The Colosseum story in the app's own voice; each word lights up as it's said */
const play = $('.play'), words = $('.words'), first = words.textContent; let audio = null, saying = 0, now = -1;
const hush = () => { if (!audio || audio.paused) return; audio.pause(); audio.currentTime = 0; finish(); }, finish = () => { cancelAnimationFrame(saying); play.textContent = 'Hear the app tell it'; words.textContent = first; now = -1; };
const speak = () => { const t = audio.currentTime + .05; let i = SAID.findIndex((s, k) => !SAID[k + 1] || t < SAID[k + 1][0][1]); if (i !== now) { now = i; words.replaceChildren(...SAID[i].flatMap(([x]) => [Object.assign(document.createElement('span'), { textContent: x }), ' '])); } [...words.children].forEach((s, k) => s.classList.toggle('said', SAID[i][k][1] <= t)); saying = requestAnimationFrame(speak); };
play.addEventListener('click', async () => { if (audio && !audio.paused) return hush(); audio ??= Object.assign(new Audio('/media/rome-story.mp3'), { onended: finish }); try { await audio.play(); play.textContent = 'Stop'; speak(); } catch { play.textContent = 'The sound didn’t load. Try again'; } });

/* The film, at its real size */
const cinema = $('.cinema'); $('.filmgo').addEventListener('click', () => { const v = Object.assign(document.createElement('video'), { controls: true, playsInline: true, autoplay: true, poster: '/media/telltours-film-2.webp' }); v.src = `https://telltours.com/assets/film/telltours-film-r41-${innerWidth > 800 ? 1080 : 720}.mp4`; cinema.prepend(v); cinema.showModal(); });
cinema.addEventListener('close', () => cinema.querySelector('video')?.remove()); $('.shut').addEventListener('click', () => cinema.close()); cinema.addEventListener('click', (e) => { if (e.target === cinema) cinema.close(); });

addEventListener('scroll', scrolled, { passive: true }); addEventListener('resize', scrolled); scrolled();
const go = () => { startWall(); startCity(); }; document.readyState === 'complete' ? go() : addEventListener('load', go);

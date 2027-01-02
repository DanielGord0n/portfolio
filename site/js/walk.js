// The TellTours page: Toronto in 3D behind one screen. It moves when you press a button or drag it, never from scrolling.
import { read, toronto } from './toronto.js?v=39';
const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)], still = matchMedia('(prefers-reduced-motion: reduce)').matches, day = matchMedia('(prefers-color-scheme: light)');
const SAID = [[0.12,0.39,0.93,1.47,1.68,2.37,2.52,3.2,3.88,4.71,5.17,5.55,5.93,6.15,6.38,6.61,6.83,7.52,7.85,8.18,8.57,8.74],[9.89,10.4,10.91,11.08,11.59,12.1,12.44,13.03,13.29,13.63,13.97,14.73,15.16,15.92],[16.77,17.04,17.46,17.88,18.16,18.79,19.07,19.34,19.83,20.18,20.67,20.95,21.44,21.59,21.79,22.05,22.31,22.51,22.87,23.18,23.38,23.74,24.18,24.34,24.45,24.72]]; // when each word of a stop is spoken in media/tower-story.mp3
const view = $('.view'), cv = $('.city'), beats = $$('.beats li'), stops = $$('.stops [aria-pressed]'), tour = $('.tour'), hour = $('.hour input');
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (v) => { v = clamp(v); return v * v * v * (v * (v * 6 - 15) + 10); }, lerp = (a, b, u) => a + (b - a) * u;
document.body.classList.add('moves');

// Each stop: where the camera is, what it looks at, how wide it sees, how far the picture moves right and up to clear the words, and what a drag turns around.
const STOPS = [
  { eye: [-330, -1330, 40], at: [40, 0, 190], fov: .6, x: .26, y: -.1, ink: 1 },
  { eye: [141, -254, 520], at: [0, 0, 479], fov: .8, x: .12, y: .16 },
  { eye: [14, 6, 330.5], at: [170, 233, 60], fov: 1.05, x: 0, y: .2, own: true },
  { eye: [21.9, -3, 358], at: [25.5, 20, 349], fov: 1.05, x: 0, y: .04, own: true },
];
const polar = ({ eye: [x, y, z] }) => [Math.atan2(y, x), Math.hypot(x, y), z];
let c = null, at = 0, q = { ...STOPS[0] }, trip = null, turn = 0, wantTurn = 0, lean = 0, wantLean = 0, raf = 0, last = 0, clock = 0, seenNow = true, playing = false, night = day.matches ? 0 : 1, wantNight = night;
const pose = (u) => { // around the tower, swinging out far enough to miss it
  const { from: a, to: b } = trip, e = ease(u), P = polar(a), Q = polar(b); let d = Q[0] - P[0]; d = Math.atan2(Math.sin(d), Math.cos(d)); const out = Math.sin(Math.PI * e) * (Math.min(P[1], Q[1]) < 60 ? 34 : 0), k = P[1] * Q[1] > 9e4 ? 0 : 1, r = Math.exp(lerp(Math.log(P[1]), Math.log(Q[1]), e)) + out * k, g = P[0] + d * e;
  return { eye: [Math.cos(g) * r, Math.sin(g) * r, lerp(P[2], Q[2], e)], at: a.at.map((v, i) => lerp(v, b.at[i], e)), fov: lerp(a.fov, b.fov, e), x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), own: u > .5 ? b.own : a.own, ink: lerp(a.ink || 0, b.ink || 0, e) };
};
const spin = (p, o, a) => { const s = Math.sin(a), k = Math.cos(a), x = p[0] - o[0], y = p[1] - o[1]; return [o[0] + x * k - y * s, o[1] + x * s + y * k, p[2]]; };
const paint = () => {
  const small = innerWidth <= 900, short = small ? 0 : clamp((880 - innerHeight) / 800, 0, .3), a = (turn + lean + (still ? 0 : Math.sin(clock * .11) * (q.own ? 1.2 : 1.6))) * Math.PI / 180, eye = q.own ? q.eye : spin(q.eye, [0, 0], a), aim = q.own ? spin(q.at, q.eye, a) : spin(q.at, [0, 0], a);
  const ink = clamp((q.ink || 0) * 2 - 1); // the name is in the sky at the skyline only
  c.draw({ eye, at: aim, fov: q.fov * (small ? 1.12 : 1 + short * .7 * (1 - ink)), sx: small ? -.26 * ink : -q.x, sy: small ? -.04 * ink : q.y + short * .72 * (1 - ink), word: small ? [.045, .09, .91] : [.025, .115, .95], ink, night: ease(night), time: clock });
};
// If frames come late, draw fewer pixels; if that isn't enough, keep the picture instead.
let slow = .012, seen = 0, scale = 1, half = false, used = performance.now(), flow = 1; const REST = 5000; // with nobody touching it, the water settles and the drawing stops
const pace = (dt) => { if (++seen < 10) return; slow = slow * .9 + dt * .1; if (slow > .09) return flatten(); if (slow > .026 && seen > 24) { if (scale > .5) { scale *= .8; c.size(scale); } else if (slow > .05) return flatten(); seen = 0; slow = .012; } };
const tick = (now) => {
  raf = 0; if (!c || !seenNow) return; raf = requestAnimationFrame(tick); const dt = Math.min(.1, (now - last) / 1000); if (lite && !trip && !grab && (half = !half)) return; last = now; if (!still) { flow += ((playing || trip || grab || now - used < REST ? 1 : 0) - flow) * (1 - Math.exp(-dt * 2.5)); clock += dt * flow; }
  if (trip) { trip.u = clamp(trip.u + dt / trip.time); q = trip.u < 1 ? pose(trip.u) : trip.to; if (trip.u === 1) trip = null; }
  const k = 1 - Math.exp(-dt * 7); turn += (wantTurn - turn) * k; lean += (wantLean - lean) * k * .4; night += clamp((wantNight - night) * k, -dt * .9, dt * .9);
  paint(); pace(lite && !trip && !grab ? dt / 2 : dt); if ((still || flow < .01) && !trip && Math.abs(night - wantNight) < .002 && Math.abs(turn - wantTurn) < .02) { cancelAnimationFrame(raf); raf = 0; }
};
const wake = () => { used = performance.now(); if (!raf && c && seenNow) { last = performance.now(); raf = requestAnimationFrame(tick); } };
const show = (i) => beats.forEach((b, k) => b.classList.toggle('on', k === i)), mark = (i) => stops.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
// with no 3D, each stop has its own picture
const NAME = ['', 'antenna', 'floor', 'edge'], photo = $('.view picture img'), first = [...$$('.view picture source')]; const picture = () => { const n = NAME[at], mode = wantNight > .5 ? 'dark' : 'light'; photo.src = n ? `/media/stop-${n}-${mode}-${n === 'edge' ? 4 : 2}.webp` : `/media/harbour-${innerWidth <= 900 ? 'small-' : ''}${mode}-1.webp`; first.forEach((s) => s.remove()); };
const go = (i, time = 3) => {
  mark(i); wantTurn = 0; clearTimeout(go.t); if (at === i) return show(i); at = i; if (!c && document.body.classList.contains('nocity')) picture();
  if (!c || still) { q = STOPS[i]; show(i); return wake(); } trip = { from: { ...q }, to: STOPS[i], u: 0, time }; show(-1); go.t = setTimeout(() => show(i), time * 380); wake();
};

/* The story in the app's own voice. The camera goes where the voice is, and each word lights up as it's said. */
const parts = beats.slice(1).map((b) => { const p = b.querySelector('p'); p.replaceChildren(...p.textContent.split(' ').flatMap((t) => [Object.assign(document.createElement('span'), { textContent: t }), ' '])); return [...p.children]; });
const spoken = (on) => { parts[0][0].textContent = on ? 'Its' : 'The'; parts[2][0].textContent = on ? 'And since' : 'Since'; }; // the voice tells it as one story
let audio = null, saying = 0;
const hush = () => { if (!playing) return; playing = false; spoken(false); audio.pause(); cancelAnimationFrame(saying); view.classList.remove('telling'); tour.textContent = 'Hear the CN Tower’s story'; };
const speak = () => { const t = audio.currentTime + .05, i = t < 8.9 ? 0 : t < 16.3 ? 1 : 2; if (at !== i + 1) go(i + 1, 2.6); parts.forEach((p, k) => p.forEach((s, n) => s.classList.toggle('said', SAID[k][k === 2 && n ? n + 1 : n] <= t))); saying = requestAnimationFrame(speak); };
tour.addEventListener('click', async () => {
  if (playing) return hush(); audio ??= Object.assign(new Audio('/media/tower-story.mp3'), { onended: () => { hush(); setTimeout(() => { if (!playing && at === 3) go(0, 3.6); }, 1600); } });
  try { audio.currentTime = 0; playing = true; tour.textContent = 'Stop'; spoken(true); view.classList.add('telling'); go(1, 3.2); await audio.play(); speak(); } catch { hush(); tour.textContent = 'The sound didn’t load. Try again'; }
});
stops.forEach((b, i) => b.addEventListener('click', () => { hush(); go(i); }));

/* Drag to look around, and slide from morning to night. The whole page follows the light. */
let grab = null; view.addEventListener('pointerdown', (e) => { if (!c || e.button || e.target.closest('a,button,input,label')) return; grab = [e.clientX, wantTurn]; });
addEventListener('pointermove', (e) => { if (grab) { wantTurn = clamp(grab[1] + (e.clientX - grab[0]) * (q.own ? -.09 : -.14), -60, 60); wake(); } else if (e.pointerType === 'mouse' && !still) { wantLean = (e.clientX / innerWidth - .5) * -3; if (view.contains(e.target)) wake(); } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { grab = null; });
const light = () => { const h = document.documentElement.classList, n = wantNight > .5; h.toggle('night', n); h.toggle('day', !n); };
hour.value = night * 100; hour.addEventListener('input', () => { wantNight = hour.value / 100; const was = document.documentElement.classList.contains('night'); light(); if (document.body.classList.contains('nocity') && was !== document.documentElement.classList.contains('night')) picture(); wake(); }); day.addEventListener('change', () => { wantNight = day.matches ? 0 : 1; hour.value = wantNight * 100; light(); wake(); });

const lite = matchMedia('(max-width: 900px), (pointer: coarse)').matches;
const flatten = () => { cancelAnimationFrame(raf); raf = 0; c = null; trip = null; document.body.classList.add('nocity'); picture(); };
const startCity = async () => {
  if (navigator.connection?.saveData) return flatten();
  try { const data = await read('/media/toronto-1.bin.gz'); await document.fonts.load('600 40px Familjen'); c = await toronto(cv, data, lite, 'TellTours'); } catch (e) { console.warn('The city needs WebGL2.', e); return flatten(); }
  q = STOPS[at]; paint(); cv.classList.add('on'); document.body.classList.add('up'); new ResizeObserver(() => { c?.size(scale); wake(); }).observe(cv);
  new IntersectionObserver(([e]) => { seenNow = e.isIntersecting; wake(); }).observe(view); wake();
};
if (new URLSearchParams(location.search).has('test')) window.toTest = { go, view: (v) => { q = { ...q, ...v }; }, size: (k) => c.size(k), set: (n) => { wantNight = night = n; light(); }, freeze: () => { cancelAnimationFrame(raf); raf = 1; clock = 12; paint(); } };

/* The film */
const cinema = $('.cinema'); $('.filmgo').addEventListener('click', () => { const v = Object.assign(document.createElement('video'), { controls: true, playsInline: true, autoplay: true, poster: '/media/telltours-film-2.webp' }); v.src = `https://telltours.com/assets/film/telltours-film-r41-${innerWidth > 800 ? 1080 : 720}.mp4`; cinema.prepend(v); cinema.showModal(); });
cinema.addEventListener('close', () => cinema.querySelector('video')?.remove()); $('.shut').addEventListener('click', () => cinema.close()); cinema.addEventListener('click', (e) => { if (e.target === cinema) cinema.close(); });

// The picture shows first. The 3D loads once the page is up, and takes over when it's ready.
const begin = () => requestAnimationFrame(() => setTimeout(startCity, 250)); document.readyState === 'complete' ? begin() : addEventListener('load', begin);

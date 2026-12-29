// The TellTours page: a 3D Rome behind one screen. It moves when you press a button or drag it, never from scrolling.
import { read, city, along } from './city.js?v=12';
const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)], still = matchMedia('(prefers-reduced-motion: reduce)').matches, day = matchMedia('(prefers-color-scheme: light)');
const SAID = [[["The",0.12],["Colosseum",0.38],["is",1.02],["the",1.22],["largest",1.47],["ancient",1.99],["amphitheatre",2.5],["ever",3.34],["built.",3.66]],[["Work",4.47],["began",4.88],["under",5.37],["the",5.86],["emperor",6.19],["Vespasian",6.85],["in",7.67],["72,",7.91],["and",8.16],["his",8.43],["son",8.7],["Titus",8.97],["finished",9.38],["it",9.99],["in",10.19],["AD",10.39],["80.",10.6]],[["It",11.22],["could",11.42],["hold",11.83],["an",12.17],["estimated",12.37],["50,000",13.04],["to",13.52],["80,000",13.72],["people,",14.19],["who",14.67],["came",14.89],["for",15.17],["gladiator",15.39],["contests,",15.96],["animal",16.46],["hunts",16.94],["and,",17.35],["for",17.69],["a",17.96],["short",18.1],["time,",18.51],["even",18.85],["mock",19.17],["sea",19.48],["battles.",19.74]]]; // when each word is spoken in media/rome-story.mp3
const view = $('.view'), rome = $('.rome'), beats = $$('.beats li'), stops = $$('.stops [aria-pressed]'), tour = $('.tour');
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (v) => { v = clamp(v); return v * v * v * (v * (v * 6 - 15) + 10); };
document.body.classList.add('moves');

const LOOK = {
  night: { bg: [.024, .039, .031], sky: [.30, .42, .38], lamp: [.95, 1.05, 1], L: [-.62, .42, .66], wall: [.205, .295, .26], mark: [.74, .79, .77], ground: [.05, .085, .075], street: [.15, .23, .2], park: [.05, .17, .115], path: [.27, .87, .58], core: [1, 1, 1] },
  day: { bg: [.875, .89, .882], sky: [.62, .66, .65], lamp: [.42, .42, .4], L: [-.62, .42, .66], wall: [.97, .98, .975], mark: [.05, .47, .3], ground: [.78, .81, .8], street: [.93, .95, .94], park: [.62, .76, .68], path: [.03, .42, .26], core: [1, 1, 1] },
};
// where the camera is at each stop: x, y, z, distance, heading, pitch, how far up the picture sits; then metres walked
const STOPS = [[640, -588, 14, 370, 146, 20, .26, 1941], [-633, 346, 14, 260, 176, 26, .3, 1], [-114, -92, 16, 370, 182, 24, .3, 1172], [640, -588, 14, 440, 162, 27, .3, 1941]];
let data = null, c = null, q = STOPS[0], at = 0, trip = null, turn = 0, wantTurn = 0, raf = 0, last = 0, ringT = 0, playing = 0;
const mix = (a, b, u) => a.map((v, i) => { let d = b[i] - v; if (i === 4) d = ((d + 540) % 360) - 180; return v + d * u; });
const pose = (u) => { // straight there with a rise in the middle, or along the street at walking height
  const { from, to, street } = trip, e = ease(u), p = mix(from, to, e), hop = Math.sin(Math.PI * e), far = Math.hypot(to[0] - from[0], to[1] - from[1]);
  if (street) { const me = along(data, p[7]), k = hop ** .6; p[0] += (me[0] - p[0]) * k; p[1] += (me[1] - p[1]) * k; p[3] += (300 - p[3]) * k; p[5] += 14 * k; p[6] *= 1 - .6 * k; } else { p[3] += hop * far * .62; p[5] += hop * Math.min(34, far * .04); p[6] *= 1 - .7 * hop; }
  return p;
};
const paint = (now) => {
  const small = innerWidth <= 900, lit = [1, 2, 3].map((i) => { const on = (k) => +(k === i || (i === 3 && k === 0)); return trip ? on(trip.a) + (on(trip.b) - on(trip.a)) * ease(trip.u * 1.2 - .1) : on(at); }), ring = still ? 999 : (now - ringT) / 1000 * 95;
  c.draw({ at: [q[0], q[1]], z: q[2], dist: q[3], az: q[4] + turn, pitch: q[5], shift: q[6] * (small ? .15 : 1), grow: 9000, walked: q[7], me: along(data, q[7]), ring, lit });
  return ring < 160;
};
// If frames come late, draw fewer pixels; if that isn't enough, keep the picture instead.
let slow = .012, seen = 0, scale = 1;
const pace = (dt) => { if (++seen < 10) return; slow = slow * .9 + dt * .1; if (slow > .07) return flatten(); if (slow > .024 && seen > 24) { if (scale > .55) { scale *= .8; c.size(scale); } else if (slow > .045) return flatten(); seen = 0; slow = .012; } };
const tick = (now) => {
  raf = 0; if (!c) return; const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (trip) { trip.u = clamp(trip.u + dt / trip.time); q = trip.u < 1 ? pose(trip.u) : trip.to; if (trip.u === 1) { trip = null; ringT = now; } }
  turn += (wantTurn - turn) * (1 - Math.exp(-dt * 10)); if (Math.abs(wantTurn - turn) < .02) turn = wantTurn;
  const more = paint(now); if (trip) pace(dt); if (c && (more || trip || turn !== wantTurn)) raf = requestAnimationFrame(tick);
};
const wake = () => { if (!raf && c) { last = performance.now(); raf = requestAnimationFrame(tick); } };
const show = (i) => { beats.forEach((b, k) => b.classList.toggle('on', k === i)); stops.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); if (i !== 3) hush(); };
const go = (i, street = false) => { // resolves when the camera has arrived
  const time = still || !c ? 0 : street ? 5.2 : 2.6, a = at; at = i; if (a === i && !trip) { wantTurn = 0; wake(); show(i); return 0; }
  wantTurn = 0; if (!c) { show(i); return 0; } if (!time) { trip = null; q = STOPS[i]; turn = 0; ringT = -1e9; show(i); wake(); return 0; }
  trip = { from: [...q], to: STOPS[i], street, time, u: 0, a, b: i }; beats.forEach((b) => b.classList.remove('on')); clearTimeout(go.t); go.t = setTimeout(() => show(i), time * 620); stops.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); if (i !== 3) hush(); wake(); return time;
};
const wait = (s, id) => new Promise((r) => setTimeout(() => r(id === playing), s * 1000));
const halt = () => { playing = 0; tour.textContent = 'Walk through Rome'; };
tour.addEventListener('click', async () => {
  if (playing) return halt(); const id = playing = Math.random(); tour.textContent = 'Stop the walk';
  if (!await wait(go(1) + 3.6, id)) return; if (!await wait(go(2, true) + 3.6, id)) return; if (!await wait(go(3, true), id)) return; halt();
});
stops.forEach((b, i) => b.addEventListener('click', () => { halt(); go(i); }));
// drag to look around
let grab = null; view.addEventListener('pointerdown', (e) => { if (!c || e.button || e.target.closest('a,button')) return; grab = [e.clientX, wantTurn]; }); addEventListener('pointermove', (e) => { if (!grab || trip) return; wantTurn = clamp(grab[1] + (e.clientX - grab[0]) * .16, -70, 70); wake(); }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { grab = null; });
const flatten = () => { cancelAnimationFrame(raf); raf = 0; c = null; trip = null; halt(); document.body.classList.add('nocity'); at = 0; show(0); };
const startCity = async () => {
  if (navigator.connection?.saveData) return flatten(); const lite = matchMedia('(max-width: 900px), (pointer: coarse)').matches;
  try { data = await read('/media/rome-1.bin.gz'); c = city(rome, data, () => (day.matches ? LOOK.day : LOOK.night), lite); } catch (e) { console.warn('The walk needs WebGL2.', e); return flatten(); }
  q = STOPS[at]; ringT = -1e9; paint(performance.now()); rome.classList.add('on'); new ResizeObserver(() => { c?.size(scale); wake(); }).observe(rome); day.addEventListener('change', wake);
};

/* The Colosseum story in the app's own voice; each word lights up as it's said */
const play = $('.play'), words = $('.words'), first = words.textContent; let audio = null, saying = 0, now = -1;
const hush = () => { if (!audio || audio.paused) return; audio.pause(); audio.currentTime = 0; finish(); }, finish = () => { cancelAnimationFrame(saying); play.textContent = 'Hear the app tell it'; words.textContent = first; now = -1; };
const speak = () => { const t = audio.currentTime + .05; let i = SAID.findIndex((s, k) => !SAID[k + 1] || t < SAID[k + 1][0][1]); if (i !== now) { now = i; words.replaceChildren(...SAID[i].flatMap(([x]) => [Object.assign(document.createElement('span'), { textContent: x }), ' '])); } [...words.children].forEach((s, k) => s.classList.toggle('said', SAID[i][k][1] <= t)); saying = requestAnimationFrame(speak); };
play.addEventListener('click', async () => { if (audio && !audio.paused) return hush(); audio ??= Object.assign(new Audio('/media/rome-story.mp3'), { onended: finish }); try { await audio.play(); play.textContent = 'Stop'; speak(); } catch { play.textContent = 'The sound didn’t load. Try again'; } });

/* The film */
const cinema = $('.cinema'); $('.filmgo').addEventListener('click', () => { const v = Object.assign(document.createElement('video'), { controls: true, playsInline: true, autoplay: true, poster: '/media/telltours-film-2.webp' }); v.src = `https://telltours.com/assets/film/telltours-film-r41-${innerWidth > 800 ? 1080 : 720}.mp4`; cinema.prepend(v); cinema.showModal(); });
cinema.addEventListener('close', () => cinema.querySelector('video')?.remove()); $('.shut').addEventListener('click', () => cinema.close()); cinema.addEventListener('click', (e) => { if (e.target === cinema) cinema.close(); });

// The picture shows first. The 3D loads once the page is up, and takes over when it's ready.
const begin = () => requestAnimationFrame(() => setTimeout(startCity, 250)); document.readyState === 'complete' ? begin() : addEventListener('load', begin);

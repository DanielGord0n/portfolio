import { read } from './model.js';
import { WALK } from './walk.js';
import { ROME } from './rome.js';
import { SEQUENCES } from '../site/js/sequences.js';
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const NAMES = { guidepoint: 'Guidepoint', telltours: 'TellTours', recivity: 'Recivity', avatars: 'Talking avatars', record: 'the math record', experience: 'my experience' };

// ---------- Opening. Each row is as tall as the model is sure.
const list = $('.rows'), rows = $$('.row'), need = $('#need'), note = $('#note'), hint = note.textContent;
let model, logo, goal = rows.map(() => 1 / 6), now = goal.slice(), running = false;
$('.record .art').textContent = SEQUENCES[2].rows.join('').replaceAll('-', '−').repeat(6);
const mouth = (c) => ({ a: [1, 1], e: [.5, 1.2], i: [.35, 1.25], y: [.35, 1.2], o: [.95, .66], u: [.55, .5], w: [.4, .45], m: [0, .95], b: [0, .95], p: [0, .95], f: [.12, 1], v: [.12, 1], l: [.5, .9], r: [.4, .75] })[c] || (/[a-z0-9]/.test(c) ? [.25, 1] : [.02, .9]);
const face = $('.avatars .art');
const mouths = (text) => { const s = (text || 'nice to meet you').slice(-7); face.innerHTML = `<svg viewBox="0 0 700 110" preserveAspectRatio="xMaxYMid meet">${[...s].map((c, i) => { const [o, w] = mouth(c.toLowerCase()), x = 700 - (s.length - i) * 98 + 50, W = 36 * w, H = 4 + 38 * o; return `<ellipse cx="${x}" cy="55" rx="${W}" ry="${H}" fill="#2a0c00"/>${o > .3 ? `<path d="M${x - W * .74} ${55 - H * .56}Q${x} ${55 - H * 1.02} ${x + W * .74} ${55 - H * .56}Z" fill="#ff7a45"/>` : ''}`; }).join('')}</svg>`; };
mouths();
let wide = [];
const measure = () => { // each name's width at 100px, wide and narrow, so it can be fitted to its row
  const t = document.createElement('b'); t.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:760 100px Mona;letter-spacing:-.012em'; document.body.append(t);
  wide = rows.map((r) => { t.textContent = $('b', r).textContent; t.style.fontStretch = '75%'; return t.offsetWidth; }); t.remove(); paint(); };
const paint = () => {
  const H = list.clientHeight, W = list.clientWidth, small = W < 760, floor = small ? 34 : 38;
  rows.forEach((r, i) => {
    const h = floor + now[i] * (H - floor * 6), b = $('b', r), big = h > (small ? 150 : 190);
    r.style.flex = `0 0 ${h}px`;
    const room = small ? W - 36 : big ? W * .6 : W * .5, k = clamp((h - 60) / 200), f = Math.min(h * (big ? (small ? .5 : .84) : .62), room / (wide[i] * (1.52 - .52 * k)) * 100, small && !big && !list.classList.contains('sorted') ? h * .4 : 999);
    b.style.fontSize = f + 'px'; b.style.fontStretch = 122 - 47 * k + '%'; b.style.top = !small ? '50%' : big ? '31%' : list.classList.contains('sorted') ? '50%' : '38%'; r.classList.toggle('big', big);
  });
};
const run = () => { let d = 0; now = now.map((x, i) => { const s = (goal[i] - x) * (still ? 1 : .13); d += Math.abs(s); return x + s; }); paint(); running = d > .0004; if (running) requestAnimationFrame(run); };
const fit = () => { need.style.fontSize = ''; const w = need.scrollWidth, c = need.clientWidth; if (w > c) need.style.fontSize = Math.max(.5, c / w) * parseFloat(getComputedStyle(need).fontSize) + 'px'; };
const answer = (text) => {
  const p = model && model(text); let top = null; mouths(text);
  if (p) { const s = Object.entries(p).filter(([n]) => n !== 'none').sort((a, b) => b[1] - a[1])[0]; if (s[1] > .4 && s[1] > p.none) top = s; }
  list.classList.toggle('sorted', !!top);
  goal = rows.map((r) => top ? p[r.dataset.name] / (1 - p.none) : 1 / 6);
  rows.forEach((r, i) => { $('.p', r).textContent = top ? Math.round(p[r.dataset.name] * 100) + '%' : ''; });
  if (!text.trim()) note.textContent = hint;
  else if (top) note.textContent = `${Math.round(top[1] * 100)}% sure you want ${NAMES[top[0]]}. Tap it or press Enter to open it.`;
  else if (model) note.innerHTML = 'Not sure enough to choose. Say a bit more, or <a href="mailto:gordondan2@gmail.com">ask me</a>.';
  logo?.turn(); if (!running) { running = true; requestAnimationFrame(run); }
  return top;
};
let mine = false, last = null;
need.addEventListener('input', () => { mine = true; fit(); last = answer(need.value); });
need.addEventListener('focus', () => { if (!mine) { mine = true; need.value = ''; last = answer(''); } });
$('#ask').addEventListener('submit', (e) => { e.preventDefault(); if (last) $(`[data-name=${last[0]}] a`).click(); });
document.fonts.load('760 100px Mona').then(measure); new ResizeObserver(() => wide.length && paint()).observe(list);
// It types one example itself, so people see what the box does. Focusing the box stops it.
const show = async () => { const s = 'an agent that sorts emails'; await new Promise((r) => setTimeout(r, 900));
  if (still) { if (!mine) { need.value = s; last = answer(s); } return; }
  for (let i = 1; i <= s.length && !mine; i++) { need.value = s.slice(0, i); fit(); if (s[i] === ' ' || i === s.length) last = answer(need.value); await new Promise((r) => setTimeout(r, 62)); } };
fetch('/js/model.json').then((r) => r.json()).then((m) => { model = read(m); mine ? (last = answer(need.value)) : show(); });
import('/js/logo.js').then((m) => m.logo($('#logo'))).then((l) => { logo = l; }).catch(() => { $('#logo').outerHTML = '<img id="logo" src="/media/logo-white.svg" alt="">'; });
new IntersectionObserver(([e]) => document.body.classList.toggle('past', !e.isIntersecting)).observe($('.top'));

// ---------- TellTours. Scrolling walks the route; a name is as big as the place is near.
const walk = $('.walk'), view = $('.view'), map = $('.map'), done = $('.done'), you = $('.you'), box = $('.places'), line = $('.line'), when = $('.now'), night = $('.night');
$('.way').setAttribute('d', WALK.route); done.setAttribute('d', WALK.route);
const L = done.getTotalLength(), M = WALK.km * 1000 / L, S = WALK.stops; done.style.strokeDasharray = L; 
const tags = S.map((s) => { const b = document.createElement('b'); b.textContent = s.name; b.style.left = s.x + 'px'; b.style.top = s.y + 'px'; box.append(b); return b; });
// Scroll is split into stops (long) and walks between them (by distance).
const STAY = .1, GO = (1 - STAY * S.length) / (S.length - 1), at = (t) => { for (let i = 0; i < S.length; i++) { const a = i * (STAY + GO); if (t <= a + STAY || i === S.length - 1) return [S[i].at, i, clamp((t - a) / STAY)]; if (t < a + STAY + GO) { const k = (t - a - STAY) / GO; return [S[i].at + (S[i + 1].at - S[i].at) * k, k < .5 ? i : i + 1, -1, k, i + 1]; } } };
const audio = $('#rome'), play = $('#play'); let said = -1;
const say = (text) => line.replaceChildren(...text.split(' ').map((w) => { const s = document.createElement('span'); s.textContent = w + ' '; return s; }));
const step = () => {
  const r = walk.getBoundingClientRect(), W = view.clientWidth, H = view.clientHeight; if (r.bottom < 0 || r.top > H) return;
  const t = clamp(-r.top / (r.height - H)), [f, i, talk, k, to] = at(t), q = done.getPointAtLength(f * L), z = Math.max(W / 430, H / 330), end = i === S.length - 1 && talk > .3;
  map.style.transform = `translate(${clamp(W * (W < 760 ? .3 : .5) - q.x * z, W - 1000 * z, 0)}px,${clamp(H * .43 - q.y * z, H - 400 * z, 0)}px) scale(${z})`; map.style.setProperty('--u', 1 / z);
  you.style.left = q.x + 'px'; you.style.top = q.y + 'px'; done.style.strokeDashoffset = L * (1 - f);
  const gap = S.map((s) => Math.hypot(s.x - q.x, s.y - q.y) * M), near = gap.indexOf(Math.min(...gap));
  S.forEach((s, j) => { const m = Math.hypot(s.x - q.x, s.y - q.y) * M, n = clamp(1 - m / 420) ** 1.6, px = 17 + n * (W < 760 ? 34 : 118), b = tags[j]; b.style.fontSize = px / z + 'px'; b.style.fontStretch = 122 - 47 * n + '%'; b.style.opacity = j !== near && gap[near] < 170 && Math.abs(s.y - S[near].y) * z < 90 && Math.abs(s.x - S[near].x) * z < 640 ? 0 : .5 + n * .5; const left = s.x - q.x > 60 || (s.labelLeft && W > 760 && n < .5); b.style.transform = `translate(${left ? '-104%' : 18 / z + 'px'},-50%)`; });
  night.style.opacity = i === S.length - 1 && talk >= 0 ? clamp(talk * 2.4) : 0; view.classList.toggle('end', end); box.style.opacity = 1 - night.style.opacity;
  if (!audio.paused || audio.currentTime) return;
  if (talk >= 0) { if (said !== i) { said = i; say(S[i].line); } const n = Math.ceil(clamp(talk * 1.7 + .06) * line.children.length); [...line.children].forEach((c, j) => c.classList.toggle('on', j < n)); when.textContent = `At ${/^(Pan|Tre|Vit|Rom|Col)/.test(S[i].name) ? 'the ' : ''}${S[i].name}. It starts talking.`; }
  else { if (said !== -1) { said = -1; line.textContent = ''; } const s = S[to]; when.textContent = `Walking. ${s.name} is ${Math.round(Math.hypot(s.x - q.x, s.y - q.y) * M / 10) * 10} m away.`; }
};
let queued = false; const ask = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; step(); }); } };
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); step();
// The real sample story, word by word.
const cue = () => { let i = 0; ROME.cues.forEach((c, k) => { if (audio.currentTime >= c[0][1] - .1) i = k; }); if (line.dataset.cue !== String(i)) { line.dataset.cue = i; say(ROME.cues[i].map(([w]) => w).join(' ')); } ROME.cues[i].forEach(([, t], j) => line.children[j].classList.toggle('on', audio.currentTime >= t - .05)); if (!audio.paused) requestAnimationFrame(cue); };
play.onclick = () => audio.paused ? audio.play() : audio.pause();
audio.onplay = () => { play.textContent = 'Pause'; when.textContent = 'A sample story from TellTours.'; delete line.dataset.cue; cue(); };
audio.onpause = () => { play.textContent = 'Hear it in the app’s voice'; }; audio.onended = () => { audio.currentTime = 0; said = -1; step(); };
new IntersectionObserver(([e]) => { if (!e.isIntersecting) { audio.pause(); audio.currentTime = 0; said = -1; } }).observe(view);
const film = $('#film'), video = $('video', film);
$('#watch').onclick = () => { audio.pause(); film.showModal(); video.play().catch(() => {}); }; film.onclose = () => video.pause(); film.onclick = (e) => { if (e.target === film) film.close(); };

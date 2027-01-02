// The TellTours page: the screen recording, and the check on a story that went wrong.
import { brief, claim, sentences } from './claims.js?v=34';
const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)], still = matchMedia('(prefers-reduced-motion: reduce)').matches, light = matchMedia('(prefers-color-scheme: light)');
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const near = (node, on, off, margin = '0px') => new IntersectionObserver(([e]) => (e.isIntersecting ? on() : off?.()), { rootMargin: margin }).observe(node);

/* The recording */
const ride = $('.phone video'), rideBtn = $('.vid'); let held = still;
const setRide = () => { const n = light.matches ? 'ride-light' : 'ride', on = !ride.paused; ride.poster = `/media/${n}-poster.webp`; ride.replaceChildren(...['webm', 'mp4'].map((t) => { const s = el('source'); s.src = `/media/${n}.${t}`; s.type = `video/${t}`; return s; })); ride.load(); if (on) ride.play().catch(() => {}); };
const label = () => { rideBtn.textContent = ride.paused ? 'Play' : 'Pause'; }; ride.addEventListener('play', label); ride.addEventListener('pause', label); label();
near(ride, () => { if (!ride.firstElementChild) { setRide(); light.addEventListener('change', setRide); } }, null, '600px');
near(ride, () => { if (!held) ride.play().catch(() => {}); }, () => ride.pause());
rideBtn.addEventListener('click', () => { held = !ride.paused; held ? ride.pause() : ride.play(); });

/* The story: say which sentence is made up, or just run the check. Then every sentence that the source doesn't back up is struck out. */
const tale = $('.tale'), src = $('.src span').textContent, told = $('.do p'), run = $('.run'), first = told.textContent, MADE = 2, lines = sentences(tale.textContent).map((t, i) => { const s = el('span', t, 'line'); s.tabIndex = 0; s.setAttribute('role', 'button'); return { s, t, i, why: claim(t, src) }; }); let busy = false, done = false;
tale.replaceChildren(...lines.flatMap(({ s }) => [s, ' '])); tale.classList.add('open');
const wait = (ms) => new Promise((r) => setTimeout(r, still ? 0 : ms));
const check = async (pick) => {
  if (busy || done) return; busy = true; tale.classList.remove('open'); lines.forEach(({ s }) => { s.removeAttribute('role'); s.tabIndex = -1; });
  if (pick !== undefined) { told.textContent = pick === MADE ? 'That’s the one. Neither number is in the source.' : 'Not that one. It’s the winds and the earthquakes.'; lines[MADE].s.classList.add('made'); await wait(2400); }
  for (const { s, why } of lines) { await wait(480); if (why) { s.classList.add('cut'); s.after(' ', el('small', why)); } }
  busy = false; done = true; run.textContent = 'Start again'; told.textContent = 'The check cuts four of the five sentences. With so little left, the app reads you the source instead.';
};
const reset = () => { lines.forEach(({ s }) => { s.className = 'line'; s.tabIndex = 0; s.setAttribute('role', 'button'); }); tale.querySelectorAll('small').forEach((n) => { n.previousSibling.remove(); n.remove(); }); tale.classList.add('open'); done = false; run.textContent = 'Just check it'; told.textContent = first; };
run.addEventListener('click', () => (done ? reset() : check()));
lines.forEach(({ s, i }) => { s.addEventListener('click', () => check(i)); s.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); check(i); } }); });
$('.own').addEventListener('submit', (e) => { e.preventDefault(); const i = $('#own'), t = i.value.trim() || i.placeholder, why = claim(t, src), o = $('.own output'); i.value = t; o.classList.add('said'); i.classList.toggle('cut', !!why); o.textContent = why ? `Cut. ${why}.` : `It gets through. ${brief(t) ? 'It’s too short for the check to judge.' : 'If it isn’t true, you beat the check.'}`; o.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }); });
$('#own').addEventListener('input', (e) => e.target.classList.remove('cut'));

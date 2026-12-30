// The TellTours page: the screen recording, and the check on a story that went wrong.
import { brief, claim, sentences } from './claims.js?v=27';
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

/* The check */
const tale = $('.tale'), src = $('.src span').textContent, told = $('.do p'), run = $('.run'), first = told.textContent, lines = sentences(tale.textContent).map((t) => { const s = el('span', t); return { s, t, why: claim(t, src) }; }); let busy = false, done = false;
tale.replaceChildren(...lines.flatMap(({ s }) => [s, ' ']));
run.addEventListener('click', async () => {
  if (busy) return; if (done) { lines.forEach(({ s, t }) => { s.className = ''; s.textContent = t; s.nextElementSibling?.matches('small') && (s.nextSibling.remove(), s.nextElementSibling.remove()); }); done = false; run.textContent = 'Check the story'; told.textContent = first; return; }
  busy = true; for (const { s, why } of lines) { if (!still) await new Promise((r) => setTimeout(r, 420)); if (why) { s.className = 'cut'; s.after(' ', el('small', why)); } } busy = false; done = true;
  run.textContent = 'Show the original'; told.textContent = 'Four of the five sentences go. The height was right, but it got cut because the rest of its sentence isn’t in the source. With so little left, the app reads the source instead.';
});
$('.own').addEventListener('submit', (e) => { e.preventDefault(); const i = $('#own'), t = i.value.trim() || i.placeholder, why = claim(t, src), o = $('.own output'); o.replaceChildren(el('b', why ? 'Cut. ' : 'It gets through. '), `“${t}” ${why ? `${why}.` : brief(t) ? 'It’s too short for the check to judge.' : 'If it isn’t true, you beat it.'}`); o.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }); });

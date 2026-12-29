// WellnessLiving: send a rush of searches and watch the line. Extra servers start only when you let them.
import { FULL } from './yard.js?v=14';
const $ = (q) => document.querySelector(q), stage = $('.yard'), box = $('.yard .pic'), still = matchMedia('(prefers-reduced-motion: reduce)').matches; let y = null, busy = false, told = '';
const say = (t) => { if (t !== told) { told = t; $('.tells').textContent = t; } }, auto = $('.auto');
const onchange = ({ waiting, running, full }) => {
  $('.waiting').textContent = waiting; $('.running').textContent = running; if (waiting > 60) busy = true; stage.classList.toggle('full', full);
  if (waiting >= FULL - 3 && !auto.checked && running === 1) say('The line is full and no extra servers start. This is what was broken.'); else if (running > 1 && waiting > 8) say(auto.checked ? 'Extra servers start by themselves, and the line gets shorter.' : `${running} servers are working through the line.`); else if (busy && running > 1) say('The line is clear, so the extra servers switch off again.'); else if (busy && waiting > 60) { if (!/full/.test(told)) say('More searches come in than one server can take.'); } else if (waiting < 50) { if (!busy || running === 1) say('Each ball is a search, and one server is keeping up.'); busy = false; }
};
(async () => {
  document.readyState === 'complete' || await new Promise((r) => addEventListener('load', r)); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 150)))); // the still picture first
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); box.append(cv); const off = () => { cv.remove(); y = null; stage.classList.add('stuck'); };
  try { const { yard } = await import('./yard.js?v=14'); y = await yard(cv, { still, onslow: off, onchange }); await y.drawn(); } catch { return off(); } cv.classList.add('on');
  new IntersectionObserver(([e]) => y?.run(e.isIntersecting)).observe(stage); const spot = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  cv.addEventListener('pointermove', (e) => { const p = spot(e); if (e.pointerType === 'mouse') y?.point(...p); cv.style.cursor = y?.hit(...p) > 0 ? 'pointer' : ''; }, { passive: true }); cv.addEventListener('click', (e) => { const i = y?.hit(...spot(e)); if (i > 0) y.start(i); });
})();
$('.rush').addEventListener('click', () => y?.rush()); auto.checked = false; auto.addEventListener('change', () => y?.scale(auto.checked));

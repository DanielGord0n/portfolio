// WellnessLiving: draw a day of traffic and see what one stuck server does to the line, then let the others start.
import { traffic, MOST, STEPS } from './traffic.js?v=30';
const $ = (q) => document.querySelector(q), cv = $('.chart canvas'), tally = $('.tally'), fix = $('.fix'), back = $('.back'), worst = $('.worst'), hour = $('.hour'), num = (v) => (Math.round(v) * 10).toLocaleString('en-CA'); let on = false;
// The number goes inside the queue, as close to its deepest part as it fits. If it fits nowhere inside, it goes in the space underneath.
let waiting = null;
const pin = () => {
  if (!waiting) return; const W = cv.clientWidth, H = cv.clientHeight / 2, w = worst.offsetWidth, h = worst.offsetHeight, pad = $('.legend').offsetLeft, peak = Math.max(...waiting), k = H / Math.max(158, peak), at = waiting.indexOf(peak) / STEPS * W, top = cv.offsetTop + H; let best = null;
  for (let i = 0; i < STEPS; i++) { const x = Math.max(pad, Math.min(W - pad - w, i / STEPS * W - w / 2)), part = waiting.slice(Math.floor(Math.max(0, x - 8) / W * STEPS), Math.ceil(Math.min(W, x + w + 8) / W * STEPS)), low = Math.min(...part) * k, far = Math.abs(x + w / 2 - at); if (low >= h + 14) { if (!best || !best.inside || far < best.far) best = { x, y: (low - h) / 2, far, inside: true }; } else if (!best?.inside) { const y = Math.max(...part) * k + 12; if (y + h <= H && (!best || far < best.far)) best = { x, y, far }; } }
  best ??= { x: pad, y: H - h }; worst.classList.toggle('few', !best.inside); worst.style.translate = `${best.x}px ${top + best.y}px`;
};
new ResizeObserver(pin).observe(cv);
const show = ({ waiting: line, peak, most, need }) => {
  worst.firstChild.textContent = num(peak); waiting = line; pin();
  tally.textContent = on ? (peak < 8 ? `Up to ${most} servers start when they’re needed. At the worst moment, ${num(peak)} searches wait.` : `All ${MOST} servers start, and ${num(peak)} searches still wait at the worst moment.`) : need < 1.02 ? 'One server is enough for this little traffic.' : `Only one server is working. At the worst moment, ${num(peak)} searches wait.`;
};
const t = traffic(cv, { onchange: show }); t.again();
fix.addEventListener('click', () => { on = !on; fix.textContent = on ? 'Break it again' : 'Let the extra servers start'; $('.day').classList.toggle('fixed', on); t.extra(on); });
back.addEventListener('click', () => { t.reset(); back.hidden = true; hour.value = 40; });
const at = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }; let down = false;
let from = null; // a finger has to move sideways before it draws, so scrolling past changes nothing
const begin = (e) => { down = true; cv.setPointerCapture(e.pointerId); t.lift(); t.draw(...at(e)); back.hidden = false; };
cv.addEventListener('pointerdown', (e) => { if (at(e)[1] > .62) return; if (e.pointerType === 'mouse') begin(e); else from = [e.clientX, e.clientY]; });
cv.addEventListener('pointermove', (e) => { const p = at(e); if (from && !down && Math.abs(e.clientX - from[0]) > 8 && Math.abs(e.clientX - from[0]) > Math.abs(e.clientY - from[1])) begin(e); if (down) for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) t.draw(...at(q)); else if (e.pointerType === 'mouse') { t.point(p[1] < .62 ? p[0] : null); cv.style.cursor = p[1] < .62 ? 'crosshair' : ''; } });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { down = false; from = null; t.lift(); if (n === 'pointercancel') t.point(null); }); cv.addEventListener('pointerleave', () => { if (!down) t.point(null); });
const tell = () => { hour.ariaValueText = `${Math.round(hour.value / STEPS * 24)} o’clock, ${num(t.value(+hour.value))} searches coming in`; }; tell();
hour.addEventListener('input', () => { t.point((+hour.value + .5) / STEPS); tell(); }); hour.addEventListener('keydown', (e) => { const by = { ArrowUp: .4, ArrowDown: -.4 }[e.key]; if (!by) return; e.preventDefault(); t.nudge(+hour.value, by); back.hidden = false; tell(); }); hour.addEventListener('focus', () => t.point((+hour.value + .5) / STEPS)); hour.addEventListener('blur', () => t.point(null));
document.body.classList.add('ready');

/* The deadlock: let one of the two go first, and the queue clears */
const knot = document.querySelector('.knot'), untie = knot.querySelector('.untie'), [first, second] = knot.querySelectorAll('.loop span'); knot.querySelectorAll('.pile li').forEach((n, i) => n.style.setProperty('--i', i));
untie.addEventListener('click', () => { const on = knot.classList.toggle('free'); first.textContent = on ? 'Starting more servers' : 'Waiting for the new servers'; second.textContent = on ? 'Working through the queue' : 'Waiting for KEDA'; untie.textContent = on ? 'Bring the loop back' : 'Break the loop'; knot.querySelector('.do p').textContent = on ? 'Now KEDA doesn’t wait. It starts servers, and the queue clears.' : 'Each one is waiting for the other.'; });

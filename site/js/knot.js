// The deadlock as a sentence that runs in a circle and never ends. Turn it by hand, or break it: the ring opens into a straight line.
const box = document.querySelector('.ring'), host = box.querySelector('.letters'), deep = box.querySelector('.deep'), btn = document.querySelector('.untie'), said = document.querySelector('.knot .do p'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TEXT = 'KEDA waits for the new servers. The new servers wait for KEDA. ', HALF = 'KEDA waits for the new servers.'.length, OLD = [5, 14], NEW = 'starts';
const pen = document.createElement('canvas').getContext('2d'), ease = (t) => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
const make = (c, k) => { const n = document.createElement('span'); n.textContent = c; n.className = k; host.append(n); return n; };
const ring = [...TEXT].map((c, i) => make(c, i >= HALF ? 'rest' : i >= OLD[0] && i < OLD[1] ? 'old' : 'keep')), fresh = [...NEW].map((c) => make(c, 'new'));
let R = 0, size = 0, arc = [], line = [], word = [], fit = 1, turn = 0, spin = 0, open = 0, want = 0, raf = 0, last = 0, left = 5;
const lay = () => {
  const r = box.getBoundingClientRect(); R = Math.min(r.width, r.height) * .43; pen.font = '600 100px Familjen'; const wide = (s) => pen.measureText(s).width / 100;
  size = 2 * Math.PI * R / wide(TEXT); host.style.fontSize = `${size}px`; const mid = (s, i) => size * (wide(s.slice(0, i)) + wide(s.slice(0, i + 1))) / 2, all = size * wide(TEXT); arc = [...TEXT].map((_, i) => mid(TEXT, i) / all * 2 * Math.PI);
  const after = TEXT.slice(0, OLD[0]) + NEW + TEXT.slice(OLD[1], HALF), full = size * wide(after); fit = Math.min(1.25, r.width * .98 / full); const at = (i) => mid(after, i) - full / 2; line = [...TEXT].map((_, i) => at(i < OLD[0] ? i : i < OLD[1] ? OLD[0] + Math.min(NEW.length - 1, i - OLD[0]) : i - OLD[1] + OLD[0] + NEW.length)); word = fresh.map((_, i) => at(OLD[0] + i)); paint();
};
const middle = () => (arc[0] + arc[HALF - 1]) / 2;
const paint = () => {
  const t = ease(open), k = (1 - t) / R, c = middle(), base = turn * (1 - t), put = (n, s, show) => { const a = s * k; n.style.transform = k > 1e-6 ? `translate(-50%,-50%) translate(${(Math.sin(a) / k).toFixed(2)}px,${((1 - Math.cos(a)) / k - R * (1 - t * .3)).toFixed(2)}px) rotate(${a.toFixed(4)}rad) scale(${(1 + (fit - 1) * t).toFixed(3)})` : `translate(-50%,-50%) translate(${s.toFixed(2)}px,${(-R * .7).toFixed(2)}px) scale(${fit.toFixed(3)})`; n.style.opacity = show; };
  ring.forEach((n, i) => { let a = arc[i] - c + base; a = ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; if (t > 0) a = arc[i] - c + base; const gone = n.className !== 'keep'; put(n, a * R * (1 - t) + (i < HALF ? line[i] * fit : a * R) * t, gone ? Math.max(0, 1 - t * 2.6) : 1); });
  fresh.forEach((n, i) => put(n, word[i] * fit * t + (arc[OLD[0]] - c) * R * (1 - t), Math.max(0, t * 2.6 - 1.6)));
  deep.style.transform = `translateY(${(R * .12 * t).toFixed(1)}px)`; const q = Math.ceil(9 * (1 - t)); deep.firstChild.textContent = q ? `${q}×` : '0'; deep.lastChild.textContent = q ? 'the limit' : 'left waiting'; box.classList.toggle('done', open === 1);
};
const tick = (now) => {
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  if (!held && left > 0 && !open && !want) { left -= dt; spin = .16 * Math.min(1, left); }
  if (!held && !open) turn += spin * dt; if (left <= 0 && !held) spin *= Math.exp(-dt * 1.6);
  if (open !== want) { open = Math.max(0, Math.min(1, open + Math.sign(want - open) * dt / 1.5)); }
  paint(); raf = open !== want || held || Math.abs(spin) > .004 ? requestAnimationFrame(tick) : 0;
};
const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
let held = false, from = 0, when = 0; const angle = (e) => { const r = box.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
box.addEventListener('pointerdown', (e) => { if (want || open) return; held = true; left = 0; spin = 0; from = angle(e); when = e.timeStamp; box.setPointerCapture(e.pointerId); go(); });
box.addEventListener('pointermove', (e) => { if (!held) return; const a = angle(e), d = Math.atan2(Math.sin(a - from), Math.cos(a - from)); turn += d; spin = spin * .6 + .4 * Math.max(-5, Math.min(5, d / Math.max(.008, (e.timeStamp - when) / 1000))); from = a; when = e.timeStamp; });
for (const n of ['pointerup', 'pointercancel']) box.addEventListener(n, () => { held = false; });
btn.addEventListener('click', () => {
  want = want ? 0 : 1; left = 0; spin = 0; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); if (still) open = want;
  btn.textContent = want ? 'Tie it again' : 'Break the loop'; said.textContent = want ? 'Once KEDA stops waiting, it starts the servers and the queue clears.' : ''; go();
});
document.fonts.ready.then(() => { lay(); new ResizeObserver(lay).observe(box); if (!still) new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); go(); } }, { threshold: .4 }).observe(box); });

// 151,892 files, one dot each. A file you open turns amber, then goes back to cheaper storage when it's left alone.
const N = 151892, box = document.querySelector('.dots'), cv = box.querySelector('canvas'), g = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const seen = new Float32Array(N), pace = new Float32Array(N), busy = new Uint8Array(N); let r = 7; const rnd = () => (r = Math.imul(r ^ r >>> 15, 1 | r) + 0x6d2b79f5 | 0, ((r ^ r >>> 13) >>> 0) / 4294967296);
const grain = new Float32Array(N); for (let i = 0; i < N; i++) grain[i] = rnd();
// files that are used together sit together, so the field cools in patches
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, soft = (v) => v * v * (3 - 2 * v), field = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = soft(x - i), v = soft(y - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
const sow = () => { for (let i = 0; i < N; i++) { const x = i % cols / cols * (W / H) * 3.2, y = Math.floor(i / cols) / (N / cols) * 3.2, v = field(x, y) * .62 + field(x * 2.7 + 9, y * 2.7) * .26 + field(x * 7 + 3, y * 7) * .12; pace[i] = .45 + v * 1.3 + grain[i] * .25; busy[i] = v + grain[i] * .16 > .74 ? 1 : 0; } };
const css = (v) => { const [a, b, c] = v.match(/\w\w/g).map((x) => parseInt(x, 16)); return 255 << 24 | c << 16 | b << 8 | a; }, AMBER = css('ffb84d'), USED = css('eef2f0'), MID = css('5f9c80'), LOW = css('1f5a43');
let W = 0, H = 0, cell = 0, cols = 0, img = null, px = null, was = null, raf = 0, until = 0, began = 0, d = 1; const START = 1.2, LEAD = 2.7; // the field is part cooled when you reach it, so you see dots and not a white slab
const lay = () => {
  W = box.clientWidth; H = box.clientHeight; if (!W || !H) return; d = Math.min(2, devicePixelRatio || 1);
  // whole squares on the canvas, stretched by a hair so the field always fills its box exactly
  cols = Math.round(Math.sqrt(N * W / H)); cell = Math.max(2, Math.round(W * d / cols)); sow();
  cv.width = cols * cell; cv.height = Math.ceil(N / cols) * cell;  img = g.createImageData(cv.width, cv.height); px = new Uint32Array(img.data.buffer); was = new Int32Array(N); paint(performance.now() / 1000);
};
const paint = (t) => {
  const s = cell < 4 ? cell : cell - 1, w = cv.width; let more = false;
  for (let i = 0; i < N; i++) { const a = (seen[i] || began ? t - (seen[i] || began) : LEAD) / pace[i]; let c; if (seen[i] && a < 1.1) c = AMBER; else if (busy[i]) c = USED; else if (still && !seen[i]) c = pace[i] > 1 ? LOW : MID; else c = a < START + 1 ? USED : a < START + 2.4 ? MID : LOW; if (c !== LOW && !(busy[i] && c === USED)) more = true; if (c === was[i]) continue; was[i] = c; let o = Math.floor(i / cols) * cell * w + i % cols * cell; for (let y = 0; y < s; y++, o += w) px.fill(c, o, o + s); }
  g.putImageData(img, 0, 0); return more && (began || seen.some(Boolean));
};
const tick = (ms) => { raf = paint(ms / 1000) ? requestAnimationFrame(tick) : 0; }, go = () => { if (!raf) raf = requestAnimationFrame(tick); };
const open = (x, y) => { const b = cv.getBoundingClientRect(), cx = (x - b.left) / b.width * cols, cy = (y - b.top) / b.height * cv.height / cell, k = Math.max(5, cols / b.width * 26), t = performance.now() / 1000; for (let j = Math.max(0, Math.floor(cy - k)); j <= cy + k; j++) for (let i = Math.max(0, Math.floor(cx - k)); i <= Math.min(cols - 1, cx + k); i++) { const n = j * cols + i, f = Math.hypot(i - cx, j - cy) / k; if (n < N && f < 1 && Math.random() > f * f) seen[n] = t; } go(); };
let from = null; box.addEventListener('pointermove', (e) => { const l = e.getCoalescedEvents?.(); for (const q of l?.length ? l : [e]) { const n = from ? Math.ceil(Math.hypot(q.clientX - from[0], q.clientY - from[1]) / 14) : 1; for (let i = 1; i <= Math.min(n, 40); i++) open(from ? from[0] + (q.clientX - from[0]) * i / n : q.clientX, from ? from[1] + (q.clientY - from[1]) * i / n : q.clientY); from = [q.clientX, q.clientY]; } });
box.addEventListener('pointerdown', (e) => { from = null; open(e.clientX, e.clientY); }); for (const n of ['pointerleave', 'pointerup', 'pointercancel']) box.addEventListener(n, () => { from = null; });
document.querySelector('.many').addEventListener('click', () => { const t = performance.now() / 1000; for (let i = 0; i < 1000; i++) seen[Math.floor(Math.random() * N)] = t + Math.random() * .3; go(); });
new ResizeObserver(lay).observe(box); lay();
new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); began = performance.now() / 1000 - LEAD; go(); } }, { threshold: .45 }).observe(box);

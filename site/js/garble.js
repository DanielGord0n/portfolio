// A wall of raw file code with a passage hidden in it. to(1) takes the letters of the passage out of the wall, to(0) puts them back.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BITS = ['%PDF-1.7', 'obj', '<</Length 612', '/Filter', '/FlateDecode>>', 'stream', 'endstream', 'endobj', '/Type/Page', '/MediaBox[0 0 612 792]', '/Font<</F1 5 0 R>>', 'xref', '0000000016 00000 n'], NOISE = 'ÃÛßïùŽžþð¢©¥§¤¬±µ¶·»¼½¿ÆÐØÞæø¹²³÷×{}[]<>/\\|~^`#$&*=+;:0123456789abcdefxyzKQVWXZ';
/* from: the element whose side padding the passage lines up with */
export const garble = (wall, words, from) => {
  const cv = wall.querySelector('canvas'), g = cv.getContext('2d');
  let r = 5, W = 0, H = 0, cells = [], flying = [], t = 0, want = 0, raf = 0, last = 0; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, ease = (v) => (v = Math.max(0, Math.min(1, v)), v * v * (3 - 2 * v));
const lay = () => {
  W = wall.clientWidth; H = wall.clientHeight; const d = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * d); cv.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0); r = 5; cells = [];
  const px = W < 700 ? 17 : Math.max(19, Math.min(27, W / 62)), step = px * 1.28; g.font = `500 ${px}px Familjen, sans-serif`;
  for (let y = step * .8; y < H; y += step) { let x = -rnd() * 60; while (x < W) { let s = rnd() < .2 ? ` ${BITS[Math.floor(rnd() * BITS.length)]} ` : NOISE[Math.floor(rnd() * NOISE.length)]; for (const c of s) { const w = g.measureText(c).width; if (c !== ' ') cells.push({ c, x, y, k: rnd() }); x += w + .6; if (x > W) break; } } }
  // where each letter of the passage ends up, as large as fits
  const pad = parseFloat(getComputedStyle(from).paddingLeft), room = W - pad * 2; let big = Math.min(H / 2.3, 190), lines = [];
  for (; big > 20; big -= 2) { g.font = `600 ${big}px Familjen, sans-serif`; g.letterSpacing = `${-.035 * big}px`; lines = ['']; for (const w of words.split(' ')) { const n = lines.at(-1) ? `${lines.at(-1)} ${w}` : w; if (g.measureText(n).width > room) lines.push(w); else lines[lines.length - 1] = n; } if (lines.length * big * 1.06 <= H * .96 && lines.every((l) => g.measureText(l).width <= room)) break; }
  const top = (H - lines.length * big * 1.06) / 2 + big * .84, pool = cells.filter((c) => c.x > 0 && c.x < W - 10); flying = []; lines.forEach((l, j) => [...l].forEach((c, i) => { if (c === ' ') return; const a = pool.splice(Math.floor(rnd() * pool.length), 1)[0]; a.used = true; flying.push({ c, was: a.c, x0: a.x, y0: a.y, x: pad + g.measureText(l.slice(0, i)).width, y: top + j * big * 1.06, k: (pad + g.measureText(l.slice(0, i)).width) / W * .6 + j / lines.length * .4 }); })); g.letterSpacing = '0px'; lay.px = px; lay.big = big; paint();
};
const paint = () => {
  g.clearRect(0, 0, W, H); g.fillStyle = '#eef2f0'; g.font = `500 ${lay.px}px Familjen, sans-serif`;
  for (const c of cells) { if (c.used) continue; const a = .13 + .49 * (1 - ease(t * 2.6 - c.k * 1.5)); g.globalAlpha = a; g.fillText(c.c, c.x, c.y); }
  for (const f of flying) { const u = ease((t - .14 - f.k * .34) / .46), s = lay.px + (lay.big - lay.px) * u; g.globalAlpha = .62 + .38 * u; g.font = `600 ${s.toFixed(1)}px Familjen, sans-serif`; g.fillText(u > .25 ? f.c : f.was, f.x0 + (f.x - f.x0) * u, f.y0 + (f.y - f.y0) * u - Math.sin(u * Math.PI) * 26); } g.globalAlpha = 1;
};
const tick = (now) => { const dt = Math.min(.05, (now - last) / 1000); last = now; t = Math.max(0, Math.min(1, t + Math.sign(want - t) * dt / 1.9)); if (Math.abs(t - want) < .004) t = want; paint(); raf = t === want ? 0 : requestAnimationFrame(tick); };
  document.fonts.load('600 40px Familjen').finally(() => new ResizeObserver(lay).observe(wall));
  return { to(v) { want = v; if (still) { t = v; paint(); } else if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } } };
};

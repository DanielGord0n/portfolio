// Four rows of signs and a copy of each that slides along underneath. Where a sign meets the same sign they join up;
// in a base sequence the joined pairs and the others always come out equal. Used on the math page and on the home page.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const count = (rows, by) => { let same = 0, all = 0; for (const r of rows) for (let i = 0; i + by < r.length; i++) { all++; if (r[i] === r[i + by]) same++; } return [same, all - same]; };

export function slide(cv, { left = 0, onchange, onpaint } = {}) {
  const g = cv.getContext('2d'); let rows = [], x = 0, want = 0, raf = 0, last = 0, col = {}, box = { cell: 20, tops: [], h: 0 };
  const look = () => { const s = getComputedStyle(cv), v = (n) => s.getPropertyValue(n).trim(); col = { plus: v('--plus'), minus: v('--minus'), plus2: v('--plus2'), minus2: v('--minus2'), join: v('--join'), sign: v('--sign'), sign2: v('--sign2') }; paint(); };
  const paint = () => {
    const W = cv.clientWidth, H = cv.clientHeight, d = Math.min(devicePixelRatio, 2); if (!W || !rows.length) return; if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    const n = rows[0].length, cell = Math.max((W - left * 2) / n, W < 900 ? 20 : 0), // on a phone the rows run off the side, so the signs stay readable
       unit = H / 4, tall = Math.min(cell < 13 ? cell * 4 : cell, unit * .36), mid = Math.min(unit * .16, Math.max(cell, 11) * .5), gap = Math.max(1, cell * .07), by = Math.round(x), pan = n * cell > W + 1 ? x * Math.max(0, n - W / cell * .72) / (n - 1) * cell : 0; box = { cell, tall, tops: [], left: left - pan };
    rows.forEach((r, k) => {
      const y = k * unit + (unit - tall * 2 - mid) * .3, y2 = y + tall + mid; box.tops.push(y);
      const part = (list, x0, y0, p, m, s1, s2) => { for (let i = 0; i < list.length; i++) { const X = x0 + i * cell; if (X > W || X + cell < 0) continue; const up = list[i] > 0; g.fillStyle = up ? p : m; g.fillRect(X + gap / 2, y0, cell - gap, tall); if (cell > 6) { g.fillStyle = up ? s1 : s2; const c = X + cell / 2, q = y0 + tall / 2, a = cell * (cell > 13 ? .2 : .3), t = Math.max(cell > 13 ? 1.5 : 1, a * .42); g.fillRect(c - a, q - t / 2, a * 2, t); if (up) g.fillRect(c - t / 2, q - a, t, a * 2); } } };
      part(r, left - pan, y, col.plus, col.minus, col.sign, col.plus); part(r, left - pan + x * cell, y2, col.plus2, col.minus2, col.sign2, col.plus2);
      const near = 1 - Math.min(1, Math.abs(x - by) * 2.6); g.fillStyle = col.join; g.globalAlpha = near;
      if (by > 0) for (let i = 0; i + by < r.length; i++) if (r[i] === r[i + by]) { const c = left - pan + (i + by + .5) * cell, w = cell * .3; g.fillRect(c - w / 2, y + tall - 1, w, mid + 2); } g.globalAlpha = 1;
    });
    onpaint?.();
  };
  const tick = (t) => { const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; const was = Math.round(x); x += (want - x) * (1 - Math.exp(-dt * 14)); if (Math.abs(want - x) < .004) x = want; if (Math.round(x) !== was) onchange?.(Math.round(x)); paint(); raf = x === want ? 0 : requestAnimationFrame(tick); };
  const wake = () => { if (still) { x = want; onchange?.(Math.round(x)); return paint(); } if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  new ResizeObserver(paint).observe(cv); matchMedia('(prefers-color-scheme: light)').addEventListener('change', look); look();
  return { rows(r) { rows = r; paint(); }, to(v, now) { want = Math.max(0, Math.min(rows[0].length - 1, v)); if (now) { x = want; onchange?.(Math.round(x)); paint(); } else wake(); }, get at() { return x; }, get want() { return want; }, get box() { return box; }, paint, look };
}

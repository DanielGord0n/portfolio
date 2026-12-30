// A day of traffic. Above the line: how much comes in, and the servers there to take it. Below the line: everything still waiting.
// A small model of a queue, worked out again every time the traffic is redrawn. Used on the WellnessLiving page and on the home page.
export const STEPS = 120, MOST = 8, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hump = (i, at, w, h) => h * Math.exp(-(((i - at) / w) ** 2));
export const DAY = Array.from({ length: STEPS }, (_, i) => .55 + hump(i, 40, 11, 5.4) + hump(i, 83, 14, 3.1));
// one server clears one unit a step; extra ones take three steps to start, and stay on until the line is gone
export function run(day, extra) {
  let line = 0, on = 1, calm = 0; const servers = [], waiting = [], asked = [];
  for (let i = 0; i < day.length; i++) { const need = Math.min(MOST, Math.max(1, Math.ceil(day[i] + line * .4))); asked.push(need); const due = extra ? asked[Math.max(0, i - 3)] : 1; if (due > on) { on = Math.min(due, on + 2); calm = 0; } else if (due < on && ++calm > 3) { on--; calm = 2; } line = Math.max(0, line + day[i] - on); servers.push(on); waiting.push(line); }
  return { servers, waiting };
}
export function traffic(cv, { onchange } = {}) {
  const g = cv.getContext('2d'), day = [...DAY]; let extra = false, now = null, want = run(day, extra), raf = 0, last = 0, col = {}, mark = -1, box = {}; now = { servers: [...want.servers], waiting: [...want.waiting] };
  const look = () => { const s = getComputedStyle(cv), v = (n) => s.getPropertyValue(n).trim(); col = { wait: v('--wait'), on: v('--server'), idle: v('--idle'), line: v('--come'), word: v('--word') }; paint(); };
  const paint = () => {
    const W = cv.clientWidth, H = cv.clientHeight, d = Math.min(devicePixelRatio, 2); if (!W) return; if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    const base = H * .5, u = (base - 14) / MOST, sx = W / STEPS, deep = (H - base) / 158; box = { base, u, sx };
    // servers: each one is a bar that is on for as long as it is needed; the part that has work is brighter
    for (let k = 0; k < MOST; k++) { let from = -1; for (let i = 0; i <= STEPS; i++) { const on = i < STEPS && now.servers[i] > k + .5; if (on && from < 0) from = i; if (!on && from >= 0) { const y = base - (k + 1) * u; g.fillStyle = col.idle; g.fillRect(from * sx + 1, y + 1.5, (i - from) * sx - 2, u - 3); g.fillStyle = col.on; for (let j = from; j < i; j++) { const busy = Math.max(0, Math.min(1, (now.waiting[j] > .5 ? 99 : day[j]) - k)); if (busy > 0) g.fillRect(j * sx + (j === from ? 1 : -.3), y + 1.5 + (u - 3) * (1 - busy), sx - (j === i - 1 ? 1 : -.3) - (j === from ? 1 : 0), (u - 3) * busy); } from = -1; } } }
    g.fillStyle = col.wait; g.beginPath(); g.moveTo(0, base); for (let i = 0; i < STEPS; i++) g.lineTo((i + .5) * sx, base + Math.min(H - base, now.waiting[i] * deep)); g.lineTo(W, base + Math.min(H - base, now.waiting[STEPS - 1] * deep)); g.lineTo(W, base); g.closePath(); g.fill();
    g.strokeStyle = col.line; g.lineWidth = Math.max(4, H * .011); g.lineJoin = g.lineCap = 'round'; g.beginPath(); day.forEach((v, i) => { const X = (i + .5) * sx, Y = base - v * u; if (!i) { g.moveTo(-9, Y); } g.lineTo(X, Y); if (i === STEPS - 1) g.lineTo(W + 9, Y); }); g.stroke();
    if (mark >= 0) { g.fillStyle = col.line; g.beginPath(); g.arc((mark + .5) * sx, base - day[mark] * u, Math.max(9, H * .022), 0, 7); g.fill(); }
  };
  const tick = (t) => { const k = still ? 1 : 1 - Math.exp(-Math.min(.05, (t - last) / 1000 || .016) * 7); last = t; let far = 0; for (const n of ['servers', 'waiting']) want[n].forEach((v, i) => { const q = v - now[n][i]; now[n][i] = Math.abs(q) < .01 ? v : now[n][i] + q * k; far = Math.max(far, Math.abs(q)); }); paint(); raf = far > .01 ? requestAnimationFrame(tick) : 0; };
  const again = () => { want = run(day, extra); onchange?.({ when: want.waiting.indexOf(Math.max(...want.waiting)) / STEPS, peak: Math.max(...want.waiting), left: want.waiting.at(-1), most: Math.max(...want.servers), need: Math.max(...day) }); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  new ResizeObserver(paint).observe(cv); matchMedia('(prefers-color-scheme: light)').addEventListener('change', look); look();
  let was = null;
  return {
    extra(v) { extra = v; again(); }, reset() { day.splice(0, STEPS, ...DAY); again(); }, look,
    point(x) { mark = x === null ? -1 : Math.max(0, Math.min(STEPS - 1, Math.floor(x * STEPS))); paint(); },
    draw(x, y) { const i = Math.max(0, Math.min(STEPS - 1, x * STEPS)), v = Math.max(.1, Math.min(MOST - .2, (box.base - y * cv.clientHeight) / box.u)), from = was ?? [i, v], n = Math.max(1, Math.ceil(Math.abs(i - from[0]))); for (let k = 0; k <= n; k++) { const c = from[0] + (i - from[0]) * k / n, h = from[1] + (v - from[1]) * k / n; for (let j = Math.max(0, Math.floor(c - 7)); j <= Math.min(STEPS - 1, c + 7); j++) { const w = Math.exp(-(((j - c) / 3) ** 2)) * (was ? .6 : 1); day[j] += (h - day[j]) * w; } } was = [i, v]; mark = Math.round(i) < STEPS ? Math.round(i) : STEPS - 1; again(); },
    lift() { was = null; }, nudge(i, by) { for (let j = 0; j < STEPS; j++) day[j] = Math.max(.1, Math.min(MOST - .2, day[j] + by * Math.exp(-(((j - i) / 6) ** 2)))); mark = i; again(); }, value(i) { return day[i]; }, again,
  };
}

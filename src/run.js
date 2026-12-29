// The run: scrolling rides a snowboarder down a mountain, past each piece of work.
import * as T from 'three';
import { SEQUENCES } from '../site/js/sequences.js';
import { STOPS, state, demos } from './demos.js';
const canvas = document.querySelector('canvas');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let gl; try { gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch (e) { document.body.classList.add('nogl'); demos(() => {}); throw e; }
gl.setPixelRatio(Math.min(devicePixelRatio, 1.75));
gl.toneMapping = T.NoToneMapping;
gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap;
const scene = new T.Scene();
scene.fog = new T.Fog('#bcd8ff', 70, 230);
const cam = new T.PerspectiveCamera(46, 1, 0.1, 900);

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const SLOPE = 0.34, LENGTH = 420;
const pathX = (z) => 6.5 * Math.sin(z * 0.075) + 2 * Math.sin(z * 0.031);
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const ground = (x, z) => {
  const off = Math.abs(x - pathX(z) * 0.5) - 16 * (1 - smooth(10, 34, Math.abs(z - STOPS[5])));   // a wide shelf for the blocks
  const crest = z > 0 ? -z * 0.9 : 0;                       // behind the start it falls away: a summit
  return Math.min(z, 0) * SLOPE + crest + smooth(12, 46, off) * (7 + 5 * Math.sin(z * 0.06 + x * 0.05) + 3 * Math.sin(x * 0.21 + z * 0.13))
    + 0.35 * Math.sin(x * 0.5 + z * 0.23) * smooth(3, 12, off);
};
const flat = (color, more) => new T.MeshLambertMaterial({ color, flatShading: true, ...more });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };

scene.add(new T.HemisphereLight('#dfeaff', '#7f9cff', 1.9));
const sun = new T.DirectionalLight('#fff0d2', 2.5);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 160 });
scene.add(sun, sun.target);

const SEQ = SEQUENCES[2].rows;

// Snow
{
  const g = new T.PlaneGeometry(170, LENGTH + 90, 84, 210); g.rotateX(-Math.PI / 2); g.translate(0, 0, -(LENGTH + 90) / 2 + 26);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + (rnd() - 0.5) * 0.9, z = p.getZ(i) + (rnd() - 0.5) * 0.9; p.setXYZ(i, x, ground(x, z), z); }
  g.computeVertexNormals();
  const m = mesh(g, flat('#f4f6ff')); m.castShadow = false; scene.add(m);
}
// Far peaks: rock below, snow above
let peaks;
{
  const peak = (x, z, y, r, h, tint) => {
    const g = new T.ConeGeometry(r, h, 7, 6); const p = g.attributes.position; const c = [];
    const jag = {}; for (let i = 0; i < p.count; i++) { const k = p.getX(i).toFixed(1) + p.getY(i).toFixed(1) + p.getZ(i).toFixed(1); const j = jag[k] ??= [rnd() - 0.5, rnd() - 0.5]; if (p.getY(i) < h * 0.49) p.setXYZ(i, p.getX(i) + j[0] * r * 0.3, p.getY(i) + j[1] * h * 0.1, p.getZ(i)); }
    const n = g.toNonIndexed(), q = n.attributes.position; const snow = new T.Color('#ffffff'), rock = new T.Color(tint);
    for (let i = 0; i < q.count; i += 3) { const top = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3 > h * (0.0 + rnd() * 0.22); for (let k = 0; k < 3; k++) c.push(...(top ? snow : rock).toArray()); }
    n.setAttribute('color', new T.Float32BufferAttribute(c, 3)); n.computeVertexNormals();
    const m = new T.Mesh(n, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false })); m.position.set(x, y, z); scene.add(m); return m;
  };
  peaks = [[-150, -420, 150, 210], [-20, -520, 190, 230], [130, -430, 150, 190], [260, -470, 180, 240], [-290, -460, 170, 230], [60, -380, 90, 110], [-80, -370, 80, 100]]
    .map(([x, z, r, h]) => { const m = peak(x, z, 0, r, h, '#5c74c9'); m.userData.z = z; return m; });
}
// Trees
{
  const N = 460, cone = new T.ConeGeometry(1, 1.5, 6), M = new T.Matrix4();
  const tree = [0, 1, 2].map(() => { const t = new T.InstancedMesh(cone, flat('#ffffff'), N); t.castShadow = true; t.receiveShadow = true; scene.add(t); return t; });
  const greens = ['#0b5d57', '#0e6f63', '#094b52', '#12806a'].map((c) => new T.Color(c));
  for (let i = 0; i < N; i++) {
    const z = 4 - rnd() * (LENGTH + 40), side = rnd() < 0.5 ? -1 : 1, clear = STOPS.some((q, k) => side === (k % 2 ? 1 : -1) && z < q + 26 && z > q - 34), x = pathX(z) * 0.5 + side * ((clear ? 46 : 17) + Math.pow(rnd(), 1.6) * 50), s = 1.1 + rnd() * 1.7, c = greens[(rnd() * 4) | 0];
    tree.forEach((t, k) => { M.makeRotationY(rnd() * 6); M.scale(new T.Vector3(s * (1.25 - k * 0.3), s * 1.2, s * (1.25 - k * 0.3))); M.setPosition(x, ground(x, z) + s * (0.9 + k * 0.95), z); t.setMatrixAt(i, M); t.setColorAt(i, c); });
  }
}
// Gates down the course. They go once the rider has passed, so they never block the view
const gates = [];
{
  const pole = new T.CylinderGeometry(0.06, 0.06, 2.6, 6), cloth = new T.PlaneGeometry(1.5, 1);
  for (let i = 1, z = -13; z > -LENGTH + 20; z -= 13.5, i++) {
    if (STOPS.some((q) => z < q + 29 && z > q - 24)) continue;
    const c = i % 2 ? '#ff2e4d' : '#1746ff', x = pathX(z) + (i % 2 ? 2.6 : -2.6), y = ground(x, z);
    const g = new T.Group(); g.position.set(x, y, z); scene.add(g); gates.push(g);
    g.add(mesh(pole, flat(c), -0.75, 1.2, 0), mesh(pole, flat(c), 0.75, 1.2, 0), mesh(cloth, flat(c, { side: T.DoubleSide }), 0, 1.75, 0));
  }
}
// The work, built beside the run
const place = (z, side, off = 8.5) => { const g = new T.Group(); const x = pathX(z) + side * off; g.position.set(x, ground(x, z) - 0.1, z); scene.add(g); return g; };
const spin = [];
{ // Guidepoint: a signpost that points where the decision model says
  const g = place(STOPS[0], 1, 6.8); g.add(mesh(new T.CylinderGeometry(0.24, 0.3, 8.6, 8), flat('#7b4a2b'), 0, 4.3, 0));
  const arms = [['Answer', '#1746ff', '#fff'], ['Look it up', '#ffc400', '#0c1c5c'], ['Ask a person', '#ff2e4d', '#fff']].map(([word, c, ink], i) => {
    const s = new T.Shape(); s.moveTo(-0.6, -0.72); s.lineTo(4.7, -0.72); s.lineTo(5.6, 0); s.lineTo(4.7, 0.72); s.lineTo(-0.6, 0.72);
    const arm = new T.Group(); arm.position.set(0, 7.3 - i * 1.9, 0.1); g.add(arm); arm.add(mesh(new T.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false }), flat(c), 0, 0, 0.2));
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    document.fonts.load('800 190px Shoulders').then(() => { const q = cv.getContext('2d'); q.fillStyle = ink; q.font = '800 190px Shoulders'; q.textBaseline = 'middle'; q.fillText(word.toUpperCase(), 10, 138); tex.needsUpdate = true; wake(); });
    const label = new T.Mesh(new T.PlaneGeometry(4.9, 1.22), new T.MeshBasicMaterial({ map: tex, transparent: true })); label.position.set(2.1, 0, 0.44); arm.add(label); return arm;
  });
  spin.push((t, at, dt) => arms.forEach((a, i) => { const on = state.pick === i; a.rotation.y += ((on ? 0.1 : 0.95 + i * 0.12) - a.rotation.y) * (1 - Math.exp(-dt * 7)); const k = a.scale.x + ((on ? 1.12 : 0.8) - a.scale.x) * (1 - Math.exp(-dt * 7)); a.scale.setScalar(k); }));
  g.rotation.y = -0.25; g.position.x -= 1;
}
{ // TellTours: a map pin the size of a house, with sound coming off it
  const g = place(STOPS[1], -1, 9); const pin = new T.Group(); g.add(pin); pin.position.y = 0.4;
  const pts = []; for (let i = 0; i <= 14; i++) { const a = -Math.PI / 2 + 0.62 + (i / 14) * (Math.PI - 0.62); pts.push(new T.Vector2(Math.max(0, Math.cos(a) * 2.6), 5.6 + Math.sin(a) * 2.6)); } pts.unshift(new T.Vector2(0.02, 0));
  pin.add(mesh(new T.LatheGeometry(pts, 14), flat('#ff7a00'))); pin.add(mesh(new T.CylinderGeometry(1.25, 1.25, 5.5, 14).rotateX(Math.PI / 2), flat('#ffffff'), 0, 5.7, 0));
  for (let k = 0; k < 3; k++) { const r = new T.Mesh(new T.TorusGeometry(3.6 + k * 1.5, 0.13, 6, 40), new T.MeshBasicMaterial({ color: '#ff7a00' })); r.rotation.x = Math.PI / 2; r.position.y = 0.7 + k * 0.02; g.add(r); spin.push((t) => { r.visible = state.talking || k === 0; r.scale.setScalar(state.talking ? 0.8 + ((t * 0.7 + k / 3) % 1) * 0.6 : 1); if (!k) pin.scale.y = pin.scale.x = 1 + (state.talking ? Math.abs(Math.sin(t * 9)) * 0.035 : 0); }); }
}
{ // Recivity: a safe, half open
  const g = place(STOPS[2], 1, 9); g.rotation.y = -0.5; const steel = flat('#23423a'), brass = flat('#e2b94a');
  g.add(mesh(new T.BoxGeometry(6, 6, 0.5), steel, 0, 3, -2.4), mesh(new T.BoxGeometry(0.5, 6, 5), steel, -2.8, 3, 0), mesh(new T.BoxGeometry(0.5, 6, 5), steel, 2.8, 3, 0), mesh(new T.BoxGeometry(6, 0.5, 5), steel, 0, 5.8, 0), mesh(new T.BoxGeometry(6, 0.5, 5), steel, 0, 0.3, 0));
  const glow = new T.Mesh(new T.PlaneGeometry(5.2, 5), new T.MeshBasicMaterial({ color: '#ffe08a' })); glow.position.set(0, 3, -2.1); g.add(glow);
  [['#fff', -1.2], ['#ff9db5', 0.1], ['#9dc3ff', 1.3]].forEach(([c, x]) => g.add(mesh(new T.BoxGeometry(0.9, 2.4, 1.6), flat(c), x, 1.8, -0.6)));
  const door = new T.Group(); door.position.set(-2.9, 3, 2.6); g.add(door); door.add(mesh(new T.BoxGeometry(5.8, 5.8, 0.5), steel, 2.9, 0, 0));
  const wheel = new T.Group(); wheel.position.set(3, 0, 0.5); door.add(wheel); wheel.add(mesh(new T.TorusGeometry(1.1, 0.16, 6, 18), brass)); for (let i = 0; i < 3; i++) { const b = mesh(new T.BoxGeometry(2.6, 0.16, 0.16), brass); b.rotation.z = i * Math.PI / 3; wheel.add(b); }
  let open = 0; spin.push((t, at, dt) => { open += ((state.open ? 1 : 0) - open) * (1 - Math.exp(-dt * 3.2)); door.rotation.y = -1.95 * open; wheel.rotation.z += dt * (state.open && open < 0.9 ? 7 : 0); glow.visible = open > 0.02; });
}
{ // DGDevs: the arch over the run
  const z = STOPS[3], x = pathX(z), g = new T.Group(); g.position.set(x, ground(x, z) - 0.2, z); scene.add(g); const blue = flat('#1746ff');
  g.add(mesh(new T.BoxGeometry(1.5, 9, 1.5), blue, -8, 4.5, 0), mesh(new T.BoxGeometry(1.5, 9, 1.5), blue, 8, 4.5, 0), mesh(new T.BoxGeometry(17.5, 3.6, 1.5), blue, 0, 8.6, 0));
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 448; const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  document.fonts.load('900 400px Shoulders').then(() => { const q = cv.getContext('2d'); q.fillStyle = '#fff'; q.font = '900 400px Shoulders'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('DGDEVS', 1024, 246); tex.needsUpdate = true; wake(); });
  const word = new T.Mesh(new T.PlaneGeometry(15.5, 3.4), new T.MeshBasicMaterial({ map: tex, transparent: true })); word.position.set(0, 8.6, 0.78); g.add(word);
}
{ // Talking avatars: a snowman that lip-syncs
  const g = place(STOPS[4], 1, 7.2); g.rotation.y = -0.45; const s = flat('#ffffff'); const ball = (r, y) => mesh(new T.IcosahedronGeometry(r, 2), s, 0, y, 0);
  g.add(ball(3, 2.3)); const head = new T.Group(); head.position.y = 4.2; g.add(head); const inner = new T.Group(); inner.position.y = -4.2; head.add(inner); inner.add(ball(2.2, 6)); const coal = flat('#10163a'); inner.add(mesh(new T.SphereGeometry(0.26, 8, 8), coal, -0.75, 6.7, 1.95), mesh(new T.SphereGeometry(0.26, 8, 8), coal, 0.75, 6.7, 1.95));
  const nose = mesh(new T.ConeGeometry(0.32, 1.7, 7).rotateX(Math.PI / 2), flat('#ff7a00'), 0, 6.15, 2.7); inner.add(nose);
  const mouth = mesh(new T.SphereGeometry(0.75, 12, 8), coal, 0, 5.2, 1.75); inner.add(mouth); let mo = 0.1, mw = 1; spin.push((t, at, dt) => { const k = 1 - Math.exp(-dt * 26); mo += (state.mouth[0] - mo) * k; mw += (state.mouth[1] - mw) * k; mouth.scale.set(mw, 0.14 + mo * 0.95, 0.5); head.rotation.z = Math.sin(t * 1.7) * 0.03 + (state.saying ? Math.sin(t * 5) * 0.04 : 0); });
  g.add(mesh(new T.TorusGeometry(1.85, 0.42, 8, 18).rotateX(Math.PI / 2), flat('#ff2e4d'), 0, 4.35, 0));
}
{ // The record: the real BS(47,46), with the copy that slides past it
  const g = place(STOPS[5], -1, 24), W = 0.52, N = SEQ.reduce((n, r) => n + r.length, 0), M = new T.Matrix4(), box = new T.BoxGeometry(1, 1, 1);
  const tint = { same: new T.Color('#1746ff'), differ: new T.Color('#ff7a00'), alone: new T.Color('#c3cce6') };
  const [a, b] = [0, 1].map(() => { const m = new T.InstancedMesh(box, flat('#ffffff'), N); m.castShadow = true; m.frustumCulled = false; g.add(m); return m; });
  g.position.z += 4; let was = -1, s = state.shift;
  const draw = () => { let i = 0; SEQ.forEach((r, k) => [...r].forEach((v, j) => {
    const put = (m, col, z, other) => { const H = v === '+' ? 1.5 : 0.45, x = col * W; const w = other === null ? 0 : 1; M.makeScale(w * W * 0.86, w * H, w * W * 0.86); M.setPosition(x, H / 2 + ground(g.position.x + x, g.position.z + z) - g.position.y, z); m.setMatrixAt(i, M); m.setColorAt(i, other === undefined ? tint.alone : other === v ? tint.same : tint.differ); };
    const n = Math.round(s), z = -k * 2.7; put(a, j, z, r[j - n]); put(b, j + s, z + 0.85, r[j + n] ?? null); i++; }));
    for (const m of [a, b]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } };
  spin.push((t, at, dt) => { s += (state.shift - s) * (1 - Math.exp(-dt * 9)); if (Math.abs(s - state.shift) < 0.004) s = state.shift; if (s !== was) { was = s; draw(); } });
}
// The rider, dressed as in Daniel's photo
const rider = new T.Group(), body = new T.Group(); scene.add(rider); rider.add(body);
{
  const sand = flat('#cdb088'), dark = flat('#1a1d26'), red = flat('#d3222f');
  const deck = new T.Shape(); deck.absarc(-1.25, 0, 0.3, Math.PI / 2, Math.PI * 1.5); deck.absarc(1.25, 0, 0.3, -Math.PI / 2, Math.PI / 2);
  const board = mesh(new T.ExtrudeGeometry(deck, { depth: 0.07, bevelEnabled: false, curveSegments: 8 }).rotateX(-Math.PI / 2), dark, 0, 0.03, 0); body.add(board);
  const limb = (a, b, r, m) => { const v = new T.Vector3().subVectors(b, a), o = mesh(new T.CapsuleGeometry(r, v.length(), 3, 7), m); o.position.copy(a).addScaledVector(v, 0.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()); body.add(o); };
  const V = (x, y, z) => new T.Vector3(x, y, z);
  limb(V(-0.5, 0.15, 0), V(-0.42, 0.62, 0.22), 0.17, sand); limb(V(-0.42, 0.62, 0.22), V(-0.14, 1.02, -0.1), 0.19, sand);
  limb(V(0.5, 0.15, 0), V(0.42, 0.62, 0.22), 0.17, sand); limb(V(0.42, 0.62, 0.22), V(0.14, 1.02, -0.1), 0.19, sand);
  body.add(mesh(new T.BoxGeometry(0.34, 0.2, 0.42), dark, -0.5, 0.16, 0), mesh(new T.BoxGeometry(0.34, 0.2, 0.42), dark, 0.5, 0.16, 0));
  limb(V(0, 1.05, -0.08), V(0.04, 1.6, 0.1), 0.3, sand);
  limb(V(0.26, 1.68, 0.08), V(0.86, 1.45, 0.22), 0.12, sand); limb(V(-0.24, 1.68, 0.08), V(-0.82, 1.5, 0.02), 0.12, sand);
  body.add(mesh(new T.IcosahedronGeometry(0.15, 1), red, 1, 1.4, 0.24), mesh(new T.IcosahedronGeometry(0.15, 1), red, -0.97, 1.45, 0));
  body.add(mesh(new T.IcosahedronGeometry(0.31, 2), dark, 0.08, 2.1, 0.12)); body.add(mesh(new T.BoxGeometry(0.2, 0.2, 0.42), flat('#ff7a00'), 0.3, 2.12, 0.14));
  body.scale.setScalar(1.15);
}
// The line carved behind the board
const S = 1400, line = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: '#a9bffb', side: T.DoubleSide }));
{ const v = [], ix = []; for (let i = 0; i <= S; i++) { const z = -LENGTH * i / S, x = pathX(z), dx = pathX(z - 0.5) - x, w = 0.16 + Math.abs(dx) * 0.5; for (const e of [-w, w]) v.push(x + e, ground(x + e, z) + 0.14, z); if (i) { const a = i * 2; ix.push(a - 2, a - 1, a, a - 1, a + 1, a); } } line.geometry.setAttribute('position', new T.Float32BufferAttribute(v, 3)); line.geometry.setIndex(ix); scene.add(line); }
// Spray off the edge
const P = 260, spray = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ color: '#ffffff', size: 0.24 })), bits = Array.from({ length: P }, () => ({ life: 0, p: new T.Vector3(0, -99, 0), v: new T.Vector3() }));
spray.geometry.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(P * 3), 3)); spray.frustumCulled = false; scene.add(spray);

let drawn = 0, awake = 0; const wake = () => { awake = performance.now() + 1600; };
let at = 0, goal = 0, last = 0, next = 0, w = 0, h = 0;
// Each stop holds the rider beside the work while its text is on screen
let keys = [];
const HOLD = [14, 14, 14, 25, 14, 14], AIM = [12, 8, 5, 2, 14, 11];   // how far short to stop, and where a phone's camera looks
const measure = () => {
  document.querySelectorAll('.stop > div').forEach((d) => d.style.setProperty('--h', `${d.offsetHeight}px`));
  keys = [[0, 0]]; const H = innerHeight;
  document.querySelectorAll('.stop').forEach((el, i) => { const top = el.offsetTop, z = STOPS[i] + HOLD[i]; keys.push([top - H * 0.25, z + 3], [top + el.offsetHeight - H, z - 1]); });
  keys.push([document.documentElement.scrollHeight - H, STOPS[5] + 12.5]);
};
const read = () => { const y = scrollY; let i = 1; while (i < keys.length - 1 && y > keys[i][0]) i++; const [a, za] = keys[i - 1], [b, zb] = keys[i]; const u = Math.min(1, Math.max(0, (y - a) / (b - a || 1))); goal = za + (zb - za) * u; };
const look = new T.Vector3();
function frame(now) {
  // Nothing moving means nothing to draw
  if (!still && now > awake && Math.abs(goal - at) < 0.002 && !state.talking && !state.saying && canvas.clientWidth === w && canvas.clientHeight === h) { last = now; next = requestAnimationFrame(frame); return; }
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; const t = now / 1000;
  if (canvas.clientWidth !== w || canvas.clientHeight !== h) { w = canvas.clientWidth; h = canvas.clientHeight; gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 60 : 46; cam.updateProjectionMatrix(); }
  const was = at; at += (goal - at) * (still ? 1 : 1 - Math.exp(-dt * 4.5)); const speed = (was - at) / dt;
  const x = pathX(at), y = ground(x, at), turn = (pathX(at - 1) - pathX(at + 1)) / 2, bend = pathX(at - 2.5) + pathX(at + 2.5) - 2 * x, go = smooth(0, -7, at);
  rider.position.set(x, y + 0.12, at); rider.rotation.set(0, 0, 0); rider.rotation.y = Math.PI / 2 * 0.86 - turn * 1.1 - (1 - go) * 1.25; rider.rotation.z = 0;
  body.rotation.x = -bend * 0.24 * go; body.rotation.z = -SLOPE * go * 0.95; 
  line.geometry.setDrawRange(0, Math.max(0, Math.floor(-at / LENGTH * S)) * 6);
  if (!still) { let born = Math.min(9, Math.abs(speed) * 0.5 * Math.abs(bend)); for (const b of bits) { if (b.life > 0) { b.life -= dt; b.v.y -= 9 * dt; b.p.addScaledVector(b.v, dt); if (b.life <= 0) b.p.y = -999; } else if (born-- > 0) { b.life = 0.5 + Math.random() * 0.5; b.p.set(x + (Math.random() - 0.5) * 1.2, y + 0.2, at + (Math.random() - 0.5)); b.v.set(-Math.sign(bend) * (2 + Math.random() * 4), 2 + Math.random() * 3.5, (Math.random() - 0.2) * 3); } }
    const a = spray.geometry.attributes.position; bits.forEach((b, i) => a.setXYZ(i, b.p.x, b.p.y, b.p.z)); a.needsUpdate = true; }
  const tall = w < h; let lean = 0, aim = 0, near = 0;
  STOPS.forEach((z, i) => { const k = Math.max(0, 1 - Math.abs(at - z - HOLD[i] + 1) / 16), side = i % 2 ? -1 : 1; near += k; lean += side * k * (i === 3 ? 0.55 : 1); aim += side * k * AIM[i]; });
  const back = 7.2 + go * (tall ? 8 : 4.5), up = 1.5 + go * (tall ? 6.4 : 4.6);
  cam.position.set(x * (1 - 0.45 * go) + (1 - go) * (tall ? 0.5 : -1.4), y + up, at + back);
  cam.position.x += lean * (tall ? 5 : -5.2); look.set(x * (1 - 0.3 * go) + (tall ? aim : lean * -1.5) + (1 - go) * (tall ? 0.5 : -1.4), y + (tall ? 2.4 : 1.95) * (1 - go) + go * (tall ? -7.5 : -2.6 - 2.6 * near), at - 13 * go); cam.lookAt(look);
  peaks.forEach((m) => { m.position.z = m.userData.z + at * 0.92; m.position.y = y - 64 + at * -0.03; });
  sun.target.position.set(x, y, at - 12); sun.position.set(x - 38, y + 34, at + 6);
  for (const s of spin) s(still ? 0.6 : t, at, still ? 9 : dt);
  for (const g of gates) g.visible = g.position.z < at + 1.5;
  gl.render(scene, cam); drawn = now;   next = still ? 0 : requestAnimationFrame(frame);
}
addEventListener('scroll', () => { read(); wake(); if (still) requestAnimationFrame(frame); }, { passive: true });
addEventListener('resize', () => { measure(); read(); if (still) requestAnimationFrame(frame); });
document.addEventListener('visibilitychange', () => { cancelAnimationFrame(next); if (!document.hidden) next = requestAnimationFrame(frame); });
measure(); read(); at = goal; wake(); demos(() => { wake(); if (still) requestAnimationFrame(frame); }); document.fonts.ready.then(() => { measure(); read(); if (still) requestAnimationFrame(frame); });
next = requestAnimationFrame(frame);
// The bar turns solid once the sky is behind it, and each stop's text sits at the bottom of the window
addEventListener('scroll', () => document.body.classList.toggle('down', scrollY > innerHeight * 0.75), { passive: true });

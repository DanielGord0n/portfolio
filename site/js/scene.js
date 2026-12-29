// The base sequence as blocks on a table. One block per sign: a plus is a large cube, a minus a small one.
// Behind stands each row; in front of it slides the copy. Plain WebGL 2, drawn only while something moves.
const VERTEX = `#version 300 es
in vec3 corner; in vec3 normal;
in vec4 place;   // x, z, footprint, height
in vec3 colour;
uniform vec4 turn;    // cos yaw, sin yaw, cos pitch, sin pitch
uniform vec4 frame;   // scale x, scale y, offset x, offset y
uniform vec4 shadow;  // colour, and 1 when drawing shadows
out vec3 shade;
void main() {
  vec3 p = vec3(place.x + corner.x * place.z, corner.y * place.w, place.y + corner.z * place.z);
  if (shadow.a > 0.5) { p.x += p.y * 0.62; p.z -= p.y * 0.34; p.y = 0.0; }
  float x = p.x * turn.x + p.z * turn.y;
  float z = -p.x * turn.y + p.z * turn.x;
  float up = p.y * turn.z - z * turn.w;
  float near = p.y * turn.w + z * turn.z;
  gl_Position = vec4(x * frame.x + frame.z, up * frame.y + frame.w, 0.5 - near / 160.0, 1.0);
  float light = normal.y > 0.5 ? 1.0 : normal.z > 0.5 ? 0.80 : 0.64;
  shade = shadow.a > 0.5 ? shadow.rgb : colour * light;
}`;
const FRAGMENT = `#version 300 es
precision mediump float;
in vec3 shade; out vec4 pixel;
void main() { pixel = vec4(shade, 1.0); }`;

const BIG = [0.86, 0.86];
const SMALL = [0.36, 0.3];
const LANE = 3.15;   // from one row to the next
const COPY = 1.22;   // from a row to its copy

// The top, front, and both sides of a unit block. The back and the base are never seen.
const FACES = [
  [[0, 1, 0], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]],
  [[0, 0, 1], [[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]]],
  [[1, 0, 0], [[1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 1, 1]]],
  [[-1, 0, 0], [[-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1]]],
  [[0, 0, -1], [[1, 0, -1], [-1, 0, -1], [-1, 1, -1], [1, 1, -1]]],
];
const BLOCK = new Float32Array(FACES.flatMap(([n, q]) =>
  [0, 1, 2, 0, 2, 3].flatMap((i) => [q[i][0] / 2, q[i][1], q[i][2] / 2, ...n])));

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

export function createScene(host, onPick, still) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const attribute = (name, size, stride, offset, divisor) => {
    const at = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride * 4, offset * 4);
    gl.vertexAttribDivisor(at, divisor);
  };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, BLOCK, gl.STATIC_DRAW);
  attribute('corner', 3, 6, 0, 0);
  attribute('normal', 3, 6, 3, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  attribute('place', 4, 7, 0, 1);
  attribute('colour', 3, 7, 4, 1);
  const uniform = (n) => gl.getUniformLocation(program, n);
  const U = { turn: uniform('turn'), frame: uniform('frame'), shadow: uniform('shadow') };
  gl.enable(gl.DEPTH_TEST);

  host.classList.add('scene');
  const labels = [...'ABCD'].map((c) => {
    const name = document.createElement('span');
    const sum = document.createElement('span');
    name.className = 'row-name';
    sum.className = 'row-sum';
    name.textContent = c;
    return { name, sum };
  });
  host.replaceChildren(canvas, ...labels.flatMap((l) => [l.name, l.sum]));

  let blocks = [];      // each: now and goal [x, z, footprint, height, r, g, b], row, col, wake
  let data = new Float32Array();
  let columns = 47;
  let palette;
  let view = { yaw: 0, pitch: 0 };
  let lean = [0, 0];    // where the pointer pulls the view
  let leaning = [0, 0];
  let size = [0, 0];
  let last = null, args = null;
  let first = true;

  const readPalette = () => {
    const css = getComputedStyle(document.documentElement);
    const get = (n) => rgb(css.getPropertyValue(n).trim());
    palette = { alone: get('--alone'), same: get('--same'), differ: get('--differ'), shadow: get('--cast'), mark: get('--ink') };
  };

  const project = (x, y, z) => {
    const { cy, sy, cp, sp } = view;
    const across = x * cy + z * sy;
    const away = -x * sy + z * cy;
    return [across, y * cp - away * sp];
  };

  // Fit the table to the width of the page. Narrow screens look along the rows, so the blocks stay large.
  function measure() {
    const w = host.clientWidth;
    const narrow = w < 640;
    const [turnBy, tiltBy] = narrow ? [1.2, 1.0] : [0.11, 0.93];
    const yaw = turnBy + leaning[0] * 0.1;
    const pitch = tiltBy + leaning[1] * 0.07;
    view = { cy: Math.cos(yaw), sy: Math.sin(yaw), cp: Math.cos(pitch), sp: Math.sin(pitch) };
    const base = { cy: Math.cos(turnBy), sy: Math.sin(turnBy), sp: Math.sin(tiltBy) };
    const wide = columns * base.cy + (3 * LANE + COPY + 1) * base.sy;
    const tall = (columns * base.sy + (3 * LANE + COPY + 1) * base.cy) * base.sp + 1;
    const margin = narrow ? 18 : 44;
    const scale = (w - 2 * margin) / wide;
    const h = Math.round(tall * scale + (narrow ? 44 : 20));
    const ratio = Math.min(devicePixelRatio || 1, 2);
    if (size[0] !== w || size[1] !== h || canvas.width !== Math.round(w * ratio)) {
      size = [w, h];
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      host.style.height = `${h}px`;
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    const middle = project((columns - 1) / 2, 0.3, (3 * LANE + COPY) / 2);
    view.scale = scale;
    view.narrow = narrow;
    view.centre = middle;
  }
  const toPage = (x, y, z) => {
    const [a, b] = project(x, y, z);
    return [size[0] / 2 + (a - view.centre[0]) * view.scale, size[1] / 2 - (b - view.centre[1]) * view.scale];
  };

  function paint() {
    measure();
    const { cy, sy, cp, sp, scale, centre } = view;
    const kx = (2 * scale) / size[0];
    const ky = (2 * scale) / size[1];
    gl.uniform4f(U.turn, cy, sy, cp, sp);
    gl.uniform4f(U.frame, kx, ky, -centre[0] * kx, -centre[1] * ky);
    blocks.forEach((b, i) => data.set(b.now, i * 7));
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.depthMask(false);
    gl.uniform4f(U.shadow, ...palette.shadow, 1);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, BLOCK.length / 6, blocks.length);
    gl.depthMask(true);
    gl.uniform4f(U.shadow, 0, 0, 0, 0);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, BLOCK.length / 6, blocks.length);
    labels.forEach(({ name, sum }, r) => {
      const z = r * LANE + COPY / 2;
      const [lx, ly] = toPage(-1.1, 0, z);
      const [rx, ry] = toPage(columns - 0.1, 0, z);
      name.style.transform = `translate(${lx}px, ${ly}px) ${view.narrow ? 'translate(-60%, 0)' : 'translate(-100%, -50%)'}`;
      sum.style.transform = `translate(${rx}px, ${ry}px) ${view.narrow ? 'translate(-40%, -100%)' : 'translate(0, -50%)'}`;
    });
  }

  function tick(time) {
    const dt = last === null ? 0.016 : Math.min(0.05, (time - last) / 1000);
    last = time;
    const k = still ? 1 : 1 - Math.exp(-dt * 11);
    let moving = false;
    for (const b of blocks) {
      if (b.wake > time && !still) { moving = true; continue; }
      for (let j = 0; j < 7; j++) {
        const d = b.goal[j] - b.now[j];
        if (Math.abs(d) > 0.002) { b.now[j] += d * k; moving = true; } else b.now[j] = b.goal[j];
      }
    }
    for (const j of [0, 1]) {
      const d = lean[j] - leaning[j];
      if (Math.abs(d) > 0.002) { leaning[j] += d * k * 0.5; moving = true; }
    }
    paint();
    if (moving) requestAnimationFrame(tick); else last = null;
  }
  const wake = () => { if (last === null) { last = performance.now(); requestAnimationFrame(tick); } };

  canvas.addEventListener('click', (e) => {
    const box = canvas.getBoundingClientRect();
    const at = [e.clientX - box.left, e.clientY - box.top];
    let best = null;
    let reach = Math.max(18, view.scale * 1.3);
    for (const b of blocks) {
      if (b.now[2] < 0.05) continue;   // slid out of sight. A copy stands for the sign it was copied from
      const [x, y] = toPage(b.now[0], b.now[3] / 2, b.now[1]);
      const d = Math.hypot(x - at[0], y - at[1]);
      if (d < reach) { reach = d; best = b; }
    }
    if (best) onPick(best.row, best.col);
  });
  if (!still && matchMedia('(hover: hover)').matches) {
    host.addEventListener('pointermove', (e) => {
      const box = host.getBoundingClientRect();
      lean = [((e.clientX - box.left) / box.width) * 2 - 1, ((e.clientY - box.top) / box.height) * 2 - 1];
      wake();
    });
    host.addEventListener('pointerleave', () => { lean = [0, 0]; wake(); });
  }
  new ResizeObserver(() => { if (host.clientWidth !== size[0]) wake(); }).observe(host);

  readPalette();
  const scene = {
    load(rows) {
      columns = rows[0].length;
      const start = performance.now();
      blocks = rows.flatMap((x, row) => [false, true].flatMap((copy) => x.map((_, col) => ({
        row, col, copy,
        now: [col, row * LANE + (copy ? COPY : 0), 0.3, 0, ...palette.alone],
        goal: [],
        wake: first ? start + col * 14 + row * 60 : 0,
      }))));
      first = false;
      data = new Float32Array(blocks.length * 7);
    },
    draw(rows, shift, sums, flipped) {
      args = [rows, shift, sums, flipped];
      for (const b of blocks) {
        const x = rows[b.row];
        const v = x[b.col];
        const other = x[b.copy ? b.col + shift : b.col - shift];
        const gone = b.copy && other === undefined;   // slid past the end of its row
        const [foot, height] = v > 0 ? BIG : SMALL;
        const marked = flipped?.[0] === b.row && flipped[1] === b.col && !b.copy;
        const tint = marked ? palette.mark : other === undefined ? palette.alone : other === v ? palette.same : palette.differ;
        b.goal = [
          b.copy ? Math.min(b.col + shift, columns + 0.5) : b.col,
          b.row * LANE + (b.copy ? COPY : 0),
          gone ? 0 : foot, gone ? 0 : height, ...tint,
        ];
      }
      labels.forEach((l, r) => { l.sum.textContent = sums[r]; });
      wake();
    },
  };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { readPalette(); if (args) scene.draw(...args); });
  canvas.addEventListener('webglcontextlost', () => host.dispatchEvent(new Event('scenelost')));
  return scene;
}

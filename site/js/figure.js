// The base sequence figure. Every number shown is computed here, from the sequences, on each move.
import { SEQUENCES } from './sequences.js';

const root = document.getElementById('figure');
const NS = 'http://www.w3.org/2000/svg';
const PITCH = 20;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const el = {
  rows: root.querySelector('.rows'),
  slider: root.querySelector('#shift'),
  strip: root.querySelector('.strip'),
  shift: root.querySelector('.out-shift'),
  sum: root.querySelector('.out-sum'),
  total: root.querySelector('.out-total'),
  verdict: root.querySelector('.verdict'),
  flip: root.querySelector('.flip'),
  undo: root.querySelector('.undo'),
  found: document.querySelector('.found'),
  tabs: [...document.querySelectorAll('[name="seq"]')],
};

let record;   // the chosen entry of SEQUENCES
let rows;     // four arrays of 1 and -1
let shift = 1;
let cells;    // per row: { top: [rect], bottom: [rect], sum: span }

const svg = (tag, attrs) => {
  const node = document.createElementNS(NS, tag);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  return node;
};
const parse = (r) => r.rows.map((x) => [...x].map((c) => (c === '+' ? 1 : -1)));

// Sum of x[i] * x[i + s]: one row against its copy moved s places.
const correlate = (x, s) => {
  let t = 0;
  for (let i = 0; i + s < x.length; i++) t += x[i] * x[i + s];
  return t;
};
const totalAt = (s) => rows.reduce((t, x) => t + correlate(x, s), 0);
const MINUS = '\u2212';

// A plus fills its cell; a minus is a small block in the middle of it.
function shape(rect, col, half, value) {
  const inset = value > 0 ? 1.5 : 6.5;
  rect.setAttribute('x', col * PITCH + inset);
  rect.setAttribute('y', half * PITCH + inset);
  rect.setAttribute('width', PITCH - 2 * inset);
  rect.setAttribute('height', PITCH - 2 * inset);
}

function build() {
  const width = rows[0].length * PITCH;
  cells = [];
  el.rows.replaceChildren(...rows.map((x, r) => {
    const line = document.createElement('div');
    line.className = 'row';
    const name = document.createElement('span');
    name.className = 'row-name';
    name.textContent = 'ABCD'[r];
    const picture = svg('svg', { viewBox: `0 0 ${width} ${2 * PITCH}`, preserveAspectRatio: 'none' });
    const top = [];
    const bottom = [];
    x.forEach((_, i) => {
      top.push(picture.appendChild(svg('rect', { 'data-row': r, 'data-col': i })));
      bottom.push(picture.appendChild(svg('rect', {})));
    });
    const sum = document.createElement('span');
    sum.className = 'row-sum';
    line.append(name, picture, sum);
    cells.push({ top, bottom, sum });
    return line;
  }));
  const last = rows[0].length - 1;
  el.slider.max = last;
  el.strip.setAttribute('viewBox', `0 0 ${last} 40`);
  el.strip.style.setProperty('--steps', last - 1);
}

function draw() {
  shift = +el.slider.value;
  const sums = rows.map((x, r) => {
    const { top, bottom, sum } = cells[r];
    x.forEach((v, i) => {
      const partner = i - shift;
      const state = partner < 0 ? 'alone' : x[partner] === v ? 'same' : 'differ';
      shape(top[i], i, 0, v);
      top[i].setAttribute('class', state);
      if (partner >= 0) shape(bottom[i], i, 1, x[partner]);
      bottom[i].setAttribute('class', partner < 0 ? 'none' : state);
    });
    const c = correlate(x, shift);
    sum.textContent = c === 0 ? '0' : (c < 0 ? MINUS : '+') + Math.abs(c);
    return c;
  });

  const total = sums.reduce((a, b) => a + b, 0);
  const equation = sums.map((n, i) => {
    const sign = n < 0 ? MINUS : '+';
    return i ? ` ${sign} ${Math.abs(n)}` : `${n < 0 ? MINUS : ''}${Math.abs(n)}`;
  }).join('');
  el.shift.textContent = shift;
  el.sum.textContent = equation;
  el.total.textContent = total < 0 ? MINUS + -total : total;
  el.slider.setAttribute('aria-valuetext', `Shift ${shift}. ${equation} equals ${total}`);

  const last = rows[0].length - 1;
  let broken = 0;
  const bars = [];
  for (let s = 1; s <= last; s++) {
    const t = totalAt(s);
    if (t) broken++;
    const height = t ? Math.min(19, Math.abs(t) * 4) : 2;
    bars.push(svg('rect', {
      x: s - 0.8, width: 0.6, y: t > 0 ? 20 - height : t < 0 ? 20 : 19, height,
      class: (t > 0 ? 'same' : t < 0 ? 'differ' : 'zero') + (s === shift ? ' now' : ''),
    }));
  }
  el.strip.replaceChildren(...bars);
  const verdict = broken
    ? `One wrong sign, and ${broken} of the ${last} shifts no longer cancel.`
    : `All ${last} shifts add up to zero.`;
  if (el.verdict.textContent !== verdict) el.verdict.textContent = verdict;
}

function restore() {
  rows = parse(record);
  el.rows.querySelectorAll('[data-flipped]').forEach((n) => n.removeAttribute('data-flipped'));
  el.undo.hidden = true;
  el.flip.hidden = false;
}

function flip(r, i) {
  restore();
  rows[r][i] *= -1;
  cells[r].top[i].setAttribute('data-flipped', '');
  el.undo.hidden = false;
  el.flip.hidden = true;
  draw();
}

function load(index, at) {
  record = SEQUENCES[index];
  rows = parse(record);
  build();
  el.slider.value = at;
  restore();
  el.found.textContent = `${record.name} was found on ${record.found}, ${record.hours} hours into a job on the ${record.cluster} cluster.`;
  draw();
}

// On arrival the rows slide a few places, once, to show what the slider does.
let intro;
const stopIntro = () => clearInterval(intro);

el.slider.addEventListener('input', () => { stopIntro(); draw(); });
el.tabs.forEach((t) => t.addEventListener('change', () => { stopIntro(); load(+t.value, el.slider.value); }));
el.rows.addEventListener('click', (e) => {
  const { row, col } = e.target.dataset;
  if (row === undefined) return;
  stopIntro();
  flip(+row, +col);
});
el.flip.addEventListener('click', () => {
  stopIntro();
  const r = Math.floor(Math.random() * 4);
  flip(r, Math.floor(Math.random() * rows[r].length));
  el.undo.focus();
});
el.undo.addEventListener('click', () => { restore(); draw(); el.flip.focus(); });

load(+(el.tabs.find((t) => t.checked)?.value ?? 2), reduced ? 9 : 1);
if (!reduced) {
  intro = setInterval(() => {
    if (shift >= 9) return stopIntro();
    el.slider.value = shift + 1;
    draw();
  }, 400);
}

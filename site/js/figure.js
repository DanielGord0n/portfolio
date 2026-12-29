// The base sequence figure. Every number shown is computed here, from the sequences, on each move.
import { SEQUENCES } from './sequences.js';
import { createScene } from './scene.js';
import { createFlat } from './flat.js';

const NS = 'http://www.w3.org/2000/svg';
const MINUS = '\u2212';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.getElementById('figure');
const $ = (s) => root.querySelector(s);
const el = {
  rows: $('.rows'), slider: $('#shift'), strip: $('.strip'), shift: $('.out-shift'), sum: $('.out-sum'),
  total: $('.out-total'), verdict: $('.verdict'), flip: $('.flip'), undo: $('.undo'),
  found: document.querySelector('.found'), tabs: [...document.querySelectorAll('[name="seq"]')],
};

let record;          // the chosen entry of SEQUENCES
let rows;            // four arrays of 1 and -1
let flipped = null;  // [row, column] of the sign the visitor changed
const parse = (r) => r.rows.map((x) => [...x].map((c) => (c === '+' ? 1 : -1)));

// Sum of x[i] * x[i + s]: one row against its copy moved s places.
const correlate = (x, s) => {
  let t = 0;
  for (let i = 0; i + s < x.length; i++) t += x[i] * x[i + s];
  return t;
};
const signed = (n) => (n === 0 ? '0' : (n < 0 ? MINUS : '+') + Math.abs(n));

function draw() {
  const shift = +el.slider.value;
  const sums = rows.map((x) => correlate(x, shift));
  view.draw(rows, shift, sums.map(signed), flipped);

  const total = sums.reduce((a, b) => a + b, 0);
  const equation = sums.map((n, i) => (i
    ? ` ${n < 0 ? MINUS : '+'} ${Math.abs(n)}`
    : `${n < 0 ? MINUS : ''}${Math.abs(n)}`)).join('');
  el.shift.textContent = shift;
  el.sum.textContent = equation;
  el.total.textContent = total < 0 ? MINUS + -total : total;
  el.slider.setAttribute('aria-valuetext', `Shift ${shift}. ${equation} equals ${total}`);

  const last = rows[0].length - 1;
  let broken = 0;
  el.strip.replaceChildren(...Array.from({ length: last }, (_, k) => {
    const s = k + 1;
    const t = rows.reduce((a, x) => a + correlate(x, s), 0);
    if (t) broken++;
    const height = t ? Math.min(19, Math.abs(t) * 4) : 2;
    const bar = document.createElementNS(NS, 'rect');
    const attrs = {
      x: s - 0.8, width: 0.6, y: t > 0 ? 20 - height : t < 0 ? 20 : 19, height,
      class: (t > 0 ? 'same' : t < 0 ? 'differ' : 'zero') + (s === shift ? ' now' : ''),
    };
    for (const a in attrs) bar.setAttribute(a, attrs[a]);
    return bar;
  }));
  const verdict = broken
    ? `One wrong sign, and ${broken} of the ${last} shifts no longer cancel.`
    : `All ${last} shifts add up to zero.`;
  if (el.verdict.textContent !== verdict) el.verdict.textContent = verdict;
}

function flip(at) {
  rows = parse(record);
  flipped = at;
  if (at) rows[at[0]][at[1]] *= -1;
  el.undo.hidden = !at;
  el.flip.hidden = !!at;
  draw();
}

function load(index, at) {
  record = SEQUENCES[index];
  rows = parse(record);
  view.load(rows);
  const last = rows[0].length - 1;
  el.slider.max = last;
  el.slider.value = at;
  el.strip.setAttribute('viewBox', `0 0 ${last} 40`);
  el.strip.style.setProperty('--steps', last - 1);
  el.found.textContent = `${record.name} was found on ${record.found}, ${record.hours} hours into a job on the ${record.cluster} cluster.`;
  flip(null);
}

// On arrival the copies slide a few places, once, to show what the slider does.
let intro;
const stopIntro = () => clearInterval(intro);

const pick = (row, col) => {
  stopIntro();
  flip(flipped && flipped[0] === row && flipped[1] === col ? null : [row, col]);
};
let view = createScene(el.rows, pick, still) ?? createFlat(el.rows, pick);
el.rows.addEventListener('scenelost', () => {
  const host = el.rows.cloneNode(false);
  host.className = 'rows';
  host.removeAttribute('style');
  el.rows.replaceWith(host);
  el.rows = host;
  view = createFlat(host, pick);
  view.load(rows);
  draw();
});

el.slider.addEventListener('input', () => { stopIntro(); draw(); });
el.tabs.forEach((t) => t.addEventListener('change', () => { stopIntro(); load(+t.value, el.slider.value); }));
el.flip.addEventListener('click', () => {
  stopIntro();
  const r = Math.floor(Math.random() * 4);
  flip([r, Math.floor(Math.random() * rows[r].length)]);
  el.undo.focus();
});
el.undo.addEventListener('click', () => { flip(null); el.flip.focus(); });

load(+(el.tabs.find((t) => t.checked)?.value ?? 2), still ? 9 : 1);
if (!still) {
  setTimeout(() => {
    if (+el.slider.value !== 1 || flipped) return;
    intro = setInterval(() => {
      if (+el.slider.value >= 9) return stopIntro();
      el.slider.value = +el.slider.value + 1;
      draw();
    }, 400);
  }, 1200);
}

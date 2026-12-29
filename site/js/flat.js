// The flat drawing, used where WebGL is missing. Same interface as scene.js.
const NS = 'http://www.w3.org/2000/svg';
const PITCH = 20;

const svg = (tag, attrs) => {
  const node = document.createElementNS(NS, tag);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  return node;
};

function shape(rect, col, half, value) {
  const inset = value > 0 ? 1.5 : 6.5;
  rect.setAttribute('x', col * PITCH + inset);
  rect.setAttribute('y', half * PITCH + inset);
  rect.setAttribute('width', PITCH - 2 * inset);
  rect.setAttribute('height', PITCH - 2 * inset);
}

export function createFlat(host, onPick) {
  let cells = [];
  host.classList.add('flat');
  host.addEventListener('click', (e) => {
    const { row, col } = e.target.dataset;
    if (row !== undefined) onPick(+row, +col);
  });
  return {
    load(rows) {
      cells = [];
      host.replaceChildren(...rows.map((x, r) => {
        const line = document.createElement('div');
        line.className = 'row';
        const name = document.createElement('span');
        name.className = 'row-name';
        name.textContent = 'ABCD'[r];
        const picture = svg('svg', { viewBox: `0 0 ${rows[0].length * PITCH} ${2 * PITCH}`, preserveAspectRatio: 'none' });
        const top = x.map((_, i) => picture.appendChild(svg('rect', { 'data-row': r, 'data-col': i })));
        const bottom = x.map(() => picture.appendChild(svg('rect', {})));
        const sum = document.createElement('span');
        sum.className = 'row-sum';
        line.append(name, picture, sum);
        cells.push({ top, bottom, sum });
        return line;
      }));
    },
    draw(rows, shift, sums, flipped) {
      rows.forEach((x, r) => {
        const { top, bottom, sum } = cells[r];
        x.forEach((v, i) => {
          const partner = i - shift;
          const state = partner < 0 ? 'alone' : x[partner] === v ? 'same' : 'differ';
          shape(top[i], i, 0, v);
          top[i].setAttribute('class', state);
          top[i].toggleAttribute('data-flipped', flipped?.[0] === r && flipped[1] === i);
          if (partner >= 0) shape(bottom[i], i, 1, x[partner]);
          bottom[i].setAttribute('class', partner < 0 ? 'none' : state);
        });
        sum.textContent = sums[r];
      });
    },
  };
}

// Messages as paper slips in five trays. How sure the model has to be decides which slips go to a person instead.
// Used on the Guidepoint page and on the home page.
import { TEAMS } from './decide.js?v=24';
const el = (t, x = '', c = '') => Object.assign(document.createElement(t), { textContent: x, className: c });
export const PERSON = TEAMS.length, cent = (v) => Math.min(99, Math.round(v * 100)); // never quite certain
export const best = (p) => p.slice(0, PERSON).reduce((m, v, i, a) => (v > a[m] ? i : m), 0);
// Where each one really belongs, by hand. The model gets some wrong, and that's the point of the slider.
export const BELONGS = { 'Do you have pizza?': [PERSON], 'Someone took my chair': [PERSON], 'Can I bring my dog on Friday?': [PERSON], 'I accepted the offer, what’s next?': [3], 'I paid, but now I can’t log in': [0, 1] };
export function trays(box, { onchange } = {}) {
  const heads = [...TEAMS, 'Needs a person'].map((t) => { const h = el('p', '', 'tray'); h.append(el('b', t), el('i')); box.append(h); return h; }), slips = []; let need = .6, narrow = null;
  const place = () => {
    const W = box.clientWidth, small = W < 640, gap = small ? 0 : Math.max(10, W * .014), cols = small ? 1 : heads.length, w = (W - gap * (cols - 1)) / cols, head = small ? 34 : 44, most = Math.max(...heads.map((_, k) => slips.filter((q) => { const b = best(q.p); return (q.p[b] >= need ? b : PERSON) === k; }).length), 4), step = small ? 31 : Math.min(96, Math.max(23, (box.clientHeight - head - 26) / most)); let y = 0, sorted = 0, wrong = 0; const piles = heads.map(() => []);
    if (small !== narrow) { narrow = small; box.classList.toggle('narrow', small); } box.classList.toggle('roomy', !small && step > 38); box.classList.toggle('snug', step <= 47); box.style.setProperty('--w', `${w}px`); box.style.setProperty('--step', `${step}px`);
    for (const s of slips) { const b = best(s.p), sure = s.p[b] >= need; s.at = sure ? b : PERSON; piles[s.at].push(s); if (sure) sorted++; s.bad = sure && s.right && !s.right.includes(b); if (s.bad) wrong++; }
    piles.forEach((pile, k) => {
      const x = small ? 0 : k * (w + gap); heads[k].style.translate = `${x}px ${small ? y : 0}px`; heads[k].lastChild.textContent = pile.length || ''; if (small) y += head;
      pile.forEach((s, i) => { const top = small ? y + i * step : head + i * step; s.li.style.translate = `${x}px ${top}px`; s.li.style.zIndex = i + 1; s.li.style.rotate = small ? '0deg' : `${s.tilt}deg`; const b = best(s.p); s.li.lastChild.textContent = s.bad ? (step <= 47 && !small ? 'wrong' : `${cent(s.p[b])}% wrong`) : `${cent(s.p[b])}%${k === PERSON ? ` ${TEAMS[b]}` : ''}`; s.li.classList.toggle('bad', s.bad); });
      if (small) y += pile.length * step + 14;
    });
    if (small) box.style.height = `${y}px`; else box.style.height = ''; onchange?.({ sorted, person: slips.length - sorted, wrong });
  };
  const list = el('ul'); box.append(list);
  const add = (text, p, mine) => { const li = el('li'); li.append(el('span', text), el('small')); list.append(li); const s = { li, p, text, right: mine ? null : BELONGS[text] ?? [best(p)], tilt: ((slips.length * 7919) % 17 - 8) / 11 }; slips.push(s); if (mine) li.classList.add('mine'); return s; };
  new ResizeObserver(place).observe(box);
  return { add, place, need(v) { need = v; place(); }, drop(s) { s.li.remove(); slips.splice(slips.indexOf(s), 1); }, slips, heads };
}

// Guidepoint: 120 labelled messages in order of the model's score. Drag the line to see what each setting costs.
import { SCORED } from './scored.js?v=28'; import { cent } from './trays.js?v=28';
const $ = (q) => document.querySelector(q), TEAM = ['IT', 'Billing', 'Sales', 'Hiring', 'a person'], bars = $('.scores .bars'), slide = $('#line'), out = $('output[for=line]'), says = $('.scores .says'), wrongs = $('.scores .wrongs'), pick = $('.scores .pick'), hint = pick.textContent;
const el = (t, x = '', c = '') => Object.assign(document.createElement(t), { textContent: x, className: c });
const all = SCORED.map(([text, right, got, p]) => { const i = el('i'); i.style.setProperty('--p', p); if (right !== got) i.className = 'off'; bars.append(i); return { i, text, right, got, p }; });
const set = () => {
  const n = slide.value / 100, sorted = all.filter((m) => m.p >= n), bad = sorted.filter((m) => m.right !== m.got), rest = all.length - sorted.length, spare = all.filter((m) => m.p < n && m.right === m.got).length;
  bars.style.setProperty('--n', n); bars.style.setProperty('--cut', sorted.length / all.length); out.textContent = slide.ariaValueText = `${slide.value}%`; all.forEach((m) => m.i.classList.toggle('person', m.p < n));
  says.replaceChildren(el('b', String(bad.length)), el('span', bad.length === 1 ? 'goes to the wrong team' : 'go to the wrong team'), el('b', String(rest)), el('span', `go to a person. The model would have sorted ${spare} of those correctly`));
  wrongs.replaceChildren(...(bad.length ? bad.slice(0, 5).map((m) => { const li = el('li'); li.append(el('b', `“${m.text}”`), el('span', `${TEAM[m.got]}, ${cent(m.p)}% sure`)); return li; }) : [el('li', 'No mistakes get through at this setting.')])); if (bad.length > 5) wrongs.append(el('li', `and ${bad.length - 5} more`, 'more'));
};
slide.addEventListener('input', set); set();
const at = (e) => { const r = bars.getBoundingClientRect(), m = all[Math.max(0, Math.min(all.length - 1, Math.floor((e.clientX - r.left) / r.width * all.length)))]; all.forEach((q) => q.i.classList.toggle('on', q === m)); pick.textContent = `“${m.text}” The model says ${TEAM[m.got]}, ${cent(m.p)}%. ${m.right === m.got ? 'That’s right.' : `It belongs with ${TEAM[m.right]}.`}`; };
bars.addEventListener('pointermove', at); bars.addEventListener('pointerdown', at); bars.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { pick.textContent = hint; all.forEach((q) => q.i.classList.remove('on')); } });
